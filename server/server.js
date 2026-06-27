'use strict';
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
require('dotenv').config({ path: '../.env' });
const mammoth = require('mammoth');


const Journal = require('./models/Journal');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;

// -------- SECURITY KEYS --------
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey12345';
let ENCRYPTION_KEY;
if (process.env.ENCRYPTION_KEY) {
  if (process.env.ENCRYPTION_KEY.length === 64 && /^[0-9a-f]+$/i.test(process.env.ENCRYPTION_KEY)) {
    ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
  } else {
    ENCRYPTION_KEY = Buffer.alloc(32);
    Buffer.from(process.env.ENCRYPTION_KEY).copy(ENCRYPTION_KEY);
  }
} else {
  console.warn('[WARN] ENCRYPTION_KEY not set — using ephemeral key. All data will be unreadable after restart!');
  ENCRYPTION_KEY = crypto.randomBytes(32);
}

// -------- ENCRYPTION HELPERS --------
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return { iv: iv.toString('hex'), encryptedData: encrypted.toString('hex') };
}

function decrypt(text, iv) {
  const ivBuffer = Buffer.from(iv, 'hex');
  const encryptedText = Buffer.from(text, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, ivBuffer);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

function hashContent(title, content) {
  return crypto.createHash('sha256').update((title || '') + '|||' + (content || '')).digest('hex');
}

// -------- HELMET (security headers) --------
app.use(helmet({
  contentSecurityPolicy: false,   // disabled so CDN scripts (esm.sh, Google Fonts) work
  crossOriginEmbedderPolicy: false,
}));

// -------- CORS --------
const allowedOrigins = process.env.ALLOWED_ORIGIN
  ? process.env.ALLOWED_ORIGIN.split(',').map(o => o.trim())
  : [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`];

app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('CORS: origin not allowed'));
  },
  credentials: true,
}));

// -------- RATE LIMITING --------
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again in 15 minutes.' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, slow down.' },
});

// -------- BODY PARSING --------
app.use(express.json({ limit: '10mb' }));

// -------- STATIC FILES --------
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '../client')));

// -------- UPLOAD STORAGE --------
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uid = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uid + path.extname(file.originalname).toLowerCase());
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_BYTES },
  fileFilter(req, file, cb) {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error('Only image files are allowed (jpeg, png, gif, webp, svg).'));
  },
});

// -------- MONGODB --------
mongoose.connect(process.env.DB_URI, {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
})
  .then(() => console.log('[DB] MongoDB connected'))
  .catch(err => {
    console.error('[DB] Connection error:', err.message);
    process.exit(1);
  });

mongoose.connection.on('disconnected', () => console.warn('[DB] Disconnected'));
mongoose.connection.on('reconnected', () => console.log('[DB] Reconnected'));

// -------- AUTH MIDDLEWARE --------
function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// -------- HEALTH CHECK --------
app.get('/health', (req, res) => res.json({ status: 'ok', ts: Date.now() }));

// -------- AUTH ROUTES --------
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ error: 'Email already in use.' });

    user = new User({ email, password });
    await user.save();

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email });
  } catch (err) {
    console.error('[AUTH] Register error:', err.message);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials.' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials.' });

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email });
  } catch (err) {
    console.error('[AUTH] Login error:', err.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

app.put('/api/auth/password', authenticate, authLimiter, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required.' });
    if (newPassword.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return res.status(400).json({ error: 'Current password is incorrect.' });

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[AUTH] Password change error:', err.message);
    res.status(500).json({ error: 'Password change failed. Please try again.' });
  }
});

// -------- USER ROUTES --------
app.delete('/api/users/me', authenticate, async (req, res) => {
  try {
    await Journal.deleteMany({ userId: req.userId });
    await User.findByIdAndDelete(req.userId);
    res.json({ message: 'Account and all journals deleted.' });
  } catch (err) {
    console.error('[USER] Delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete account. Please try again.' });
  }
});

// -------- JOURNAL ROUTES --------

// Sync local journals to cloud
app.post('/api/journals/sync', authenticate, apiLimiter, async (req, res) => {
  try {
    const { journals } = req.body;
    if (!Array.isArray(journals)) return res.status(400).json({ error: 'journals must be an array.' });

    let added = 0;
    await Promise.all(journals.map(async (j) => {
      if (!j.title && !j.content) return;
      const cHash = hashContent(j.title, j.content);
      const exists = await Journal.exists({ userId: req.userId, contentHash: cHash });
      if (!exists) {
        const payload = JSON.stringify({ title: j.title || '', content: j.content || '' });
        const { iv, encryptedData } = encrypt(payload);
        await Journal.create({ userId: req.userId, date: j.date, encryptedData, contentHash: cHash, iv });
        added++;
      }
    }));

    res.json({ message: 'Sync complete', added });
  } catch (err) {
    console.error('[SYNC] Error:', err.message);
    res.status(500).json({ error: 'Sync failed. Please try again.' });
  }
});

// Server-side search (decrypts + filters in memory — safe for personal app)
app.get('/api/journals/search', authenticate, apiLimiter, async (req, res) => {
  try {
    const q = (req.query.q || '').toLowerCase().trim();
    if (!q) return res.json([]);

    const docs = await Journal.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
    const results = [];
    for (const doc of docs) {
      try {
        const decrypted = JSON.parse(decrypt(doc.encryptedData, doc.iv));
        const hay = ((decrypted.title || '') + ' ' + stripHtml(decrypted.content || '')).toLowerCase();
        if (hay.includes(q)) {
          results.push({ _id: doc._id, date: doc.date, title: decrypted.title, content: decrypted.content, updatedAt: doc.updatedAt });
        }
      } catch { /* skip corrupted */ }
    }
    res.json(results);
  } catch (err) {
    console.error('[SEARCH] Error:', err.message);
    res.status(500).json({ error: 'Search failed.' });
  }
});

function stripHtml(html) {
  return (html || '').replace(/<[^>]*>/g, ' ');
}

// Paginated list
app.get('/api/journals', authenticate, apiLimiter, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 100));
    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      Journal.find({ userId: req.userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Journal.countDocuments({ userId: req.userId }),
    ]);

    const journals = [];
    for (const doc of docs) {
      try {
        const decrypted = JSON.parse(decrypt(doc.encryptedData, doc.iv));
        journals.push({ _id: doc._id, date: doc.date, title: decrypted.title, content: decrypted.content, updatedAt: doc.updatedAt });
      } catch { /* skip */ }
    }

    res.json({ journals, total, page, limit, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('[JOURNALS] List error:', err.message);
    res.status(500).json({ error: 'Failed to load journals.' });
  }
});

// By date
app.get('/api/journals/date/:date', authenticate, apiLimiter, async (req, res) => {
  try {
    const docs = await Journal.find({ userId: req.userId, date: req.params.date }).sort({ createdAt: -1 }).lean();
    const journals = [];
    for (const doc of docs) {
      try {
        const d = JSON.parse(decrypt(doc.encryptedData, doc.iv));
        journals.push({ _id: doc._id, date: doc.date, title: d.title, content: d.content });
      } catch { /* skip */ }
    }
    res.json(journals);
  } catch (err) {
    console.error('[JOURNALS] By-date error:', err.message);
    res.status(500).json({ error: 'Failed to load journals for this date.' });
  }
});

// Single journal
app.get('/api/journals/:id', authenticate, apiLimiter, async (req, res) => {
  try {
    const doc = await Journal.findOne({ _id: req.params.id, userId: req.userId }).lean();
    if (!doc) return res.status(404).json({ error: 'Journal not found.' });
    const d = JSON.parse(decrypt(doc.encryptedData, doc.iv));
    res.json({ _id: doc._id, date: doc.date, title: d.title, content: d.content, updatedAt: doc.updatedAt });
  } catch (err) {
    console.error('[JOURNALS] Get error:', err.message);
    res.status(500).json({ error: 'Failed to load journal.' });
  }
});

// Create
app.post('/api/journals', authenticate, apiLimiter, async (req, res) => {
  try {
    const { title, content, date } = req.body;
    if (!title && !content) return res.status(400).json({ error: 'Journal cannot be empty.' });

    const cHash = hashContent(title, content);
    const payload = JSON.stringify({ title: title || '', content: content || '' });
    const { iv, encryptedData } = encrypt(payload);

    const saved = await Journal.create({ userId: req.userId, date, encryptedData, contentHash: cHash, iv });
    res.json({ _id: saved._id, date: saved.date, title, content });
  } catch (err) {
    console.error('[JOURNALS] Create error:', err.message);
    res.status(500).json({ error: 'Failed to save journal.' });
  }
});

// Update
app.put('/api/journals/:id', authenticate, apiLimiter, async (req, res) => {
  try {
    const { title, content } = req.body;
    const cHash = hashContent(title, content);
    const payload = JSON.stringify({ title: title || '', content: content || '' });
    const { iv, encryptedData } = encrypt(payload);

    const updated = await Journal.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { encryptedData, contentHash: cHash, iv, updatedAt: new Date() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Journal not found.' });
    res.json({ _id: updated._id, date: updated.date, title, content, updatedAt: updated.updatedAt });
  } catch (err) {
    console.error('[JOURNALS] Update error:', err.message);
    res.status(500).json({ error: 'Failed to update journal.' });
  }
});

// Delete
app.delete('/api/journals/:id', authenticate, apiLimiter, async (req, res) => {
  try {
    const deleted = await Journal.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ error: 'Journal not found.' });
    res.json({ message: 'Journal deleted.' });
  } catch (err) {
    console.error('[JOURNALS] Delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete journal.' });
  }
});

// -------- IMAGE UPLOAD (auth required) --------
app.post('/api/upload', authenticate, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File too large. Maximum is 5 MB.' });
      return res.status(400).json({ error: err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) return res.status(400).json({ error: 'No image provided.' });
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

// -------- MEDIA UPLOAD (audio, video, pdf, docx) --------
const MEDIA_ALLOWED_MIME = new Set([
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/aac',
  'video/mp4', 'video/webm', 'video/ogg',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);

const mediaUpload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter(req, file, cb) {
    if (MEDIA_ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    // Also allow by extension for browsers that misreport mime
    const ext = path.extname(file.originalname).toLowerCase();
    const extAllowed = ['.mp3','.wav','.ogg','.webm','.aac','.mp4','.pdf','.docx','.doc'];
    if (extAllowed.includes(ext)) return cb(null, true);
    cb(new Error('Unsupported file type.'));
  },
});

app.post('/api/upload/media', authenticate, (req, res) => {
  mediaUpload.single('file')(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File too large. Maximum is 50 MB.' });
      return res.status(400).json({ error: err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) return res.status(400).json({ error: 'No file provided.' });

    const url = `/uploads/${req.file.filename}`;
    const mime = req.file.mimetype;
    const name = req.file.originalname;
    const ext = path.extname(name).toLowerCase();

    // Determine type category
    let type = 'file';
    if (mime.startsWith('audio/') || ['.mp3','.wav','.ogg','.aac'].includes(ext)) type = 'audio';
    else if (mime.startsWith('video/') || ['.mp4','.webm'].includes(ext)) type = 'video';
    else if (mime === 'application/pdf' || ext === '.pdf') type = 'pdf';
    else if (['.docx','.doc'].includes(ext)) type = 'docx';

    // For DOCX: convert to HTML via mammoth
    let convertedHtml = null;
    if (type === 'docx') {
      try {
        const result = await mammoth.convertToHtml({ path: req.file.path });
        convertedHtml = result.value;
      } catch (convErr) {
        console.error('[MEDIA] DOCX conversion failed:', convErr.message);
      }
    }

    res.json({ url, type, name, size: req.file.size, convertedHtml });
  });
});


// -------- 404 / ERROR HANDLERS --------
app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[SERVER] Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

// -------- PROCESS SAFETY --------
process.on('uncaughtException', (err) => console.error('[PROCESS] uncaughtException:', err));
process.on('unhandledRejection', (reason) => console.error('[PROCESS] unhandledRejection:', reason));

// -------- START --------
app.listen(PORT, () => console.log(`[SERVER] Running on http://localhost:${PORT}`));
