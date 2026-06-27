const mongoose = require('mongoose');

const JournalSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  date: {
    type: String, // YYYY-MM-DD
    required: true,
  },
  encryptedData: {
    type: String,
    required: true,
  },
  contentHash: {
    type: String,
    required: true,
  },
  iv: {
    type: String,
    required: true,
  },
}, {
  timestamps: true, // auto-manages createdAt + updatedAt
});

// Compound indexes for efficient per-user queries
JournalSchema.index({ userId: 1, createdAt: -1 });
JournalSchema.index({ userId: 1, date: -1 });
JournalSchema.index({ userId: 1, contentHash: 1 }); // fast dedup check on sync

module.exports = mongoose.model('Journal', JournalSchema);
