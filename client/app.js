import { Editor, Node, mergeAttributes } from 'https://esm.sh/@tiptap/core@2';
import StarterKit from 'https://esm.sh/@tiptap/starter-kit@2';
import Underline from 'https://esm.sh/@tiptap/extension-underline@2';
import TextAlign from 'https://esm.sh/@tiptap/extension-text-align@2';
import Image from 'https://esm.sh/@tiptap/extension-image@2';
import Placeholder from 'https://esm.sh/@tiptap/extension-placeholder@2';
import CharacterCount from 'https://esm.sh/@tiptap/extension-character-count@2';
import TaskList from 'https://esm.sh/@tiptap/extension-task-list@2';
import TaskItem from 'https://esm.sh/@tiptap/extension-task-item@2';
import Table from 'https://esm.sh/@tiptap/extension-table@2';
import TableRow from 'https://esm.sh/@tiptap/extension-table-row@2';
import TableCell from 'https://esm.sh/@tiptap/extension-table-cell@2';
import TableHeader from 'https://esm.sh/@tiptap/extension-table-header@2';

// ============================================================
// CUSTOM TIPTAP NODES: AUDIO & VIDEO
// ============================================================
const AudioNode = Node.create({
  name: 'audio',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      src:   { default: null },
      title: { default: null },
      width: { default: '100%' },
    };
  },
  parseHTML() { return [{ tag: 'div[data-audio]' }]; },
  renderHTML({ HTMLAttributes }) {
    const { src, title, width } = HTMLAttributes;
    return ['div', { 'data-audio': '', class: 'media-node media-audio', style: `width:${width||'100%'}` },
      ['audio', { controls: '', src, preload: 'metadata' }],
      ['div', { class: 'media-node-label' }, title || 'Audio'],
    ];
  },
  addNodeView() {
    return ({ node, getPos, editor: ed }) => {
      const wrap = document.createElement('div');
      wrap.className = 'media-node media-audio';
      wrap.style.width = node.attrs.width || '100%';
      wrap.contentEditable = 'false';

      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = node.attrs.src;
      audio.preload = 'metadata';

      const label = document.createElement('div');
      label.className = 'media-node-label';
      label.textContent = node.attrs.title || 'Audio';

      const handle = document.createElement('div');
      handle.className = 'media-resize-handle';

      wrap.appendChild(audio);
      wrap.appendChild(label);
      wrap.appendChild(handle);

      // Resize via drag
      let startX, startW;
      handle.addEventListener('mousedown', e => {
        e.preventDefault();
        startX = e.clientX;
        startW = wrap.offsetWidth;
        const onMove = mv => {
          const newW = Math.max(200, startW + (mv.clientX - startX));
          wrap.style.width = newW + 'px';
        };
        const onUp = () => {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          if (typeof getPos === 'function') {
            ed.chain().command(({ tr }) => {
              tr.setNodeMarkup(getPos(), undefined, { ...node.attrs, width: wrap.style.width });
              return true;
            }).run();
          }
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      return { dom: wrap };
    };
  },
});

const VideoNode = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      src:   { default: null },
      title: { default: null },
      width: { default: '100%' },
    };
  },
  parseHTML() { return [{ tag: 'div[data-video]' }]; },
  renderHTML({ HTMLAttributes }) {
    const { src, title, width } = HTMLAttributes;
    return ['div', { 'data-video': '', class: 'media-node media-video', style: `width:${width||'100%'}` },
      ['video', { controls: '', src, preload: 'metadata' }],
      ['div', { class: 'media-node-label' }, title || 'Video'],
    ];
  },
  addNodeView() {
    return ({ node, getPos, editor: ed }) => {
      const wrap = document.createElement('div');
      wrap.className = 'media-node media-video';
      wrap.style.width = node.attrs.width || '100%';
      wrap.contentEditable = 'false';

      const video = document.createElement('video');
      video.controls = true;
      video.src = node.attrs.src;
      video.preload = 'metadata';
      video.style.width = '100%';

      const label = document.createElement('div');
      label.className = 'media-node-label';
      label.textContent = node.attrs.title || 'Video';

      const handle = document.createElement('div');
      handle.className = 'media-resize-handle';

      wrap.appendChild(video);
      wrap.appendChild(label);
      wrap.appendChild(handle);

      let startX, startW;
      handle.addEventListener('mousedown', e => {
        e.preventDefault();
        startX = e.clientX;
        startW = wrap.offsetWidth;
        const onMove = mv => {
          const newW = Math.max(240, startW + (mv.clientX - startX));
          wrap.style.width = newW + 'px';
          video.style.width = '100%';
        };
        const onUp = () => {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          if (typeof getPos === 'function') {
            ed.chain().command(({ tr }) => {
              tr.setNodeMarkup(getPos(), undefined, { ...node.attrs, width: wrap.style.width });
              return true;
            }).run();
          }
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      return { dom: wrap };
    };
  },
});


// ============================================================
// CUSTOM TIPTAP NODES: SPOTIFY EMBED
// ============================================================
const SpotifyNode = Node.create({
  name: 'spotify',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      trackId:    { default: null },
      trackName:  { default: 'Unknown Track' },
      artistName: { default: '' },
      albumArt:   { default: '' },
      trackUrl:   { default: '' },
    };
  },
  parseHTML() {
    return [{
      tag: 'div[data-spotify]',
      getAttrs: el => ({
        trackId:    el.getAttribute('data-track-id')    || null,
        trackName:  el.getAttribute('data-track-name')  || '',
        artistName: el.getAttribute('data-artist-name') || '',
        albumArt:   el.getAttribute('data-album-art')   || '',
        trackUrl:   el.getAttribute('data-track-url')   || '',
      }),
    }];
  },
  renderHTML({ HTMLAttributes }) {
    const { trackId, trackName, artistName, albumArt, trackUrl } = HTMLAttributes;
    if (!trackId) return ['div', { 'data-spotify': '' }];
    return ['div', {
      'data-spotify':    '',
      'data-track-id':   trackId,
      'data-track-name': trackName   || '',
      'data-artist-name':artistName  || '',
      'data-album-art':  albumArt    || '',
      'data-track-url':  trackUrl    || '',
      class: 'spotify-node',
    },
      ['iframe', {
        src: `https://open.spotify.com/embed/track/${trackId}?utm_source=generator&theme=0`,
        width: '100%',
        height: '152',
        frameborder: '0',
        allowtransparency: 'true',
        allow: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture',
        loading: 'lazy',
        style: 'display:block;border:none;border-radius:10px;',
      }],
    ];
  },
  addNodeView() {
    return ({ node }) => {
      const { trackId } = node.attrs;

      const wrap = document.createElement('div');
      wrap.className = 'spotify-node';
      wrap.setAttribute('data-spotify', '');
      if (trackId) wrap.setAttribute('data-track-id', trackId);
      wrap.contentEditable = 'false';

      if (trackId) {
        const iframe = document.createElement('iframe');
        iframe.src = `https://open.spotify.com/embed/track/${trackId}?utm_source=generator&theme=0`;
        iframe.width = '100%';
        iframe.height = '152';
        iframe.frameBorder = '0';
        iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        iframe.loading = 'lazy';
        iframe.style.cssText = 'display:block;border:none;border-radius:10px;';
        wrap.appendChild(iframe);
      } else {
        wrap.textContent = 'Spotify track unavailable.';
      }

      return { dom: wrap };
    };
  },
});


// ============================================================
// STATE
// ============================================================
let authToken = localStorage.getItem('authToken');
let currentUser = localStorage.getItem('currentUser');
let currentJournalId = null;
let isDirty = false;
let lastSavedAt = null;
let allJournals = [];
let spotlightIndex = 0;
let filteredItems = [];
let editor = null;

// Spotify state
let spotifyToken        = localStorage.getItem('spotifyToken')        || null;
let spotifyRefreshToken = localStorage.getItem('spotifyRefreshToken') || null;
let spotifyTokenExpiry  = parseInt(localStorage.getItem('spotifyTokenExpiry') || '0', 10);

function isSpotifyConnected() {
  return !!(spotifyToken && Date.now() < spotifyTokenExpiry);
}

function saveSpotifyTokens({ access_token, refresh_token, expires_in }) {
  spotifyToken        = access_token;
  spotifyRefreshToken = refresh_token || spotifyRefreshToken;
  spotifyTokenExpiry  = Date.now() + (parseInt(expires_in, 10) || 3600) * 1000;
  localStorage.setItem('spotifyToken',        spotifyToken);
  localStorage.setItem('spotifyRefreshToken', spotifyRefreshToken || '');
  localStorage.setItem('spotifyTokenExpiry',  String(spotifyTokenExpiry));
}

function clearSpotifyTokens() {
  spotifyToken = null;
  spotifyRefreshToken = null;
  spotifyTokenExpiry = 0;
  localStorage.removeItem('spotifyToken');
  localStorage.removeItem('spotifyRefreshToken');
  localStorage.removeItem('spotifyTokenExpiry');
}

// ============================================================
// THEME
// ============================================================
const html = document.documentElement;
let theme = localStorage.getItem('theme') || 'dark';
html.setAttribute('data-theme', theme);

function toggleTheme() {
  theme = theme === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
}

// ============================================================
// DOM REFS
// ============================================================
const loadingBar      = document.getElementById('loading-bar');
const statusWords     = document.getElementById('status-words');
const statusRead      = document.getElementById('status-read');
const statusDate      = document.getElementById('status-date');
const statusSave      = document.getElementById('status-save');
const statusHint      = document.getElementById('status-hint');
const statusFormat    = document.getElementById('status-format');
const overlay         = document.getElementById('overlay');
const overlayContent  = document.getElementById('overlay-content');
const spotlightOverlay   = document.getElementById('spotlight-overlay');
const spotlightInput     = document.getElementById('spotlight-input');
const spotlightResults   = document.getElementById('spotlight-results');
const confirmOverlay  = document.getElementById('confirm-overlay');
const confirmTitle    = document.getElementById('confirm-title');
const confirmMsg      = document.getElementById('confirm-msg');
const confirmOk       = document.getElementById('confirm-ok');
const confirmCancel   = document.getElementById('confirm-cancel');
const confirmIcon     = document.getElementById('confirm-icon');
const contextMenu     = document.getElementById('context-menu');
const ctxOpenSpotlight = document.getElementById('ctx-open-spotlight');

// ============================================================
// LOADING BAR
// ============================================================
let _loadCount = 0;
function showLoading() { _loadCount++; loadingBar.classList.add('active'); }
function hideLoading() { _loadCount = Math.max(0, _loadCount - 1); if (_loadCount === 0) loadingBar.classList.remove('active'); }

// ============================================================
// STATUS BAR
// ============================================================
function updateStatusDate() {
  const now = new Date();
  statusDate.textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
setInterval(updateStatusDate, 60000);
updateStatusDate();

function updateSaveStatus(state, text) {
  statusSave.className = state || '';
  statusSave.textContent = text || 'Ready';
}

function timeSince(date) {
  const seconds = Math.floor((Date.now() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

setInterval(() => {
  if (lastSavedAt && !isDirty) {
    updateSaveStatusMobile('saved', `Saved ${timeSince(lastSavedAt)}`);
  }
}, 60000);

// Status hint click → open spotlight
statusHint.addEventListener('click', openSpotlight);

// ============================================================
// WORD COUNT
// ============================================================
function updateWordCount() {
  if (!editor) return;
  const words = editor.storage.characterCount.words();
  const readMin = Math.max(1, Math.ceil(words / 200));
  statusWords.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
  statusRead.textContent = `${readMin} min read`;
}

// ============================================================
// FORMAT STATUS INDICATORS
// ============================================================
const FORMAT_CHECKS = [
  { key: 'bold',        label: 'B',  check: e => e.isActive('bold') },
  { key: 'italic',      label: 'I',  check: e => e.isActive('italic') },
  { key: 'underline',   label: 'U',  check: e => e.isActive('underline') },
  { key: 'strike',      label: 'S',  check: e => e.isActive('strike') },
  { key: 'code',        label: '`',  check: e => e.isActive('code') },
  { key: 'h1',          label: 'H1', check: e => e.isActive('heading', { level: 1 }) },
  { key: 'h2',          label: 'H2', check: e => e.isActive('heading', { level: 2 }) },
  { key: 'h3',          label: 'H3', check: e => e.isActive('heading', { level: 3 }) },
  { key: 'bulletList',  label: '—',  check: e => e.isActive('bulletList') },
  { key: 'orderedList', label: '1.', check: e => e.isActive('orderedList') },
  { key: 'blockquote',  label: '"',  check: e => e.isActive('blockquote') },
  { key: 'taskList',    label: '✓',  check: e => e.isActive('taskList') },
  { key: 'table',       label: '⊞',  check: e => e.isActive('table') },
];

function updateFormatStatus() {
  if (!editor) return;
  statusFormat.innerHTML = '';
  for (const f of FORMAT_CHECKS) {
    if (f.check(editor)) {
      const tag = document.createElement('span');
      tag.className = 'fmt-tag';
      tag.textContent = f.label;
      statusFormat.appendChild(tag);
    }
  }
}

// ============================================================
// TIPTAP EDITOR INIT
// ============================================================
editor = new Editor({
  element: document.getElementById('editor'),
  extensions: [
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    Underline,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Image.configure({ inline: false, allowBase64: false }),
    Placeholder.configure({ placeholder: 'Start writing…' }),
    CharacterCount,
    TaskList,
    TaskItem.configure({ nested: true }),
    Table.configure({ resizable: true }),
    TableRow,
    TableCell,
    TableHeader,
    AudioNode,
    VideoNode,
    SpotifyNode,
  ],
  content: '',
  autofocus: true,
  editorProps: {
    attributes: { spellcheck: 'false' },
  },
  onUpdate() {
    isDirty = true;
    updateWordCount();
    updateFormatStatus();
    detectSpotlightTrigger();
  },
  onSelectionUpdate() {
    updateFormatStatus();
    updateContextMenuForTable();
  },
});

// ============================================================
// SPOTLIGHT TRIGGER (>/ or >?)
// ============================================================
function detectSpotlightTrigger() {
  if (!editor) return;
  const { state } = editor;
  const { selection } = state;
  if (!selection.empty) return;
  const { $from } = selection;
  const textBefore = $from.nodeBefore?.text || '';
  if (textBefore.endsWith('>/') || textBefore.endsWith('>?')){
    editor.chain().deleteRange({ from: $from.pos - 2, to: $from.pos }).run();
    openSpotlight();
  }
}

// ============================================================
// FOCUS TRAP UTILITY
// ============================================================
function trapFocus(container) {
  const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';
  function getFocusable() {
    return [...container.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
  }
  function handler(e) {
    if (e.key !== 'Tab') return;
    const els = getFocusable();
    if (!els.length) { e.preventDefault(); return; }
    const first = els[0], last = els[els.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !container.contains(document.activeElement)) {
        e.preventDefault(); last.focus();
      }
    } else {
      if (document.activeElement === last || !container.contains(document.activeElement)) {
        e.preventDefault(); first.focus();
      }
    }
  }
  container.addEventListener('keydown', handler);
  // Auto-focus first focusable element
  requestAnimationFrame(() => { getFocusable()[0]?.focus(); });
  return () => container.removeEventListener('keydown', handler);
}

// ============================================================
// CONTEXT MENU (right-click on editor)
// ============================================================
let _ctxCleanup = null;
let ctxFocusIndex = 0;

function getCtxItems() {
  return [...contextMenu.querySelectorAll('.ctx-item:not([disabled])')] ;
}

function showContextMenu(x, y) {
  // Update active states
  contextMenu.querySelectorAll('.ctx-item[data-action]').forEach(btn => {
    const action = btn.dataset.action;
    if (!action || !editor) return;
    let active = false;
    switch (action) {
      case 'bold':        active = editor.isActive('bold'); break;
      case 'italic':      active = editor.isActive('italic'); break;
      case 'underline':   active = editor.isActive('underline'); break;
      case 'strike':      active = editor.isActive('strike'); break;
      case 'code':        active = editor.isActive('code'); break;
      case 'h1':          active = editor.isActive('heading', { level: 1 }); break;
      case 'h2':          active = editor.isActive('heading', { level: 2 }); break;
      case 'h3':          active = editor.isActive('heading', { level: 3 }); break;
      case 'bulletList':  active = editor.isActive('bulletList'); break;
      case 'orderedList': active = editor.isActive('orderedList'); break;
      case 'blockquote':  active = editor.isActive('blockquote'); break;
    }
    btn.classList.toggle('active', active);
  });

  contextMenu.classList.remove('hidden');
  // Position, keep in viewport
  const menuW = 215;
  const menuH = contextMenu.offsetHeight || 360;
  let px = Math.min(x, window.innerWidth - menuW - 8);
  let py = Math.min(y, window.innerHeight - menuH - 8);
  contextMenu.style.left = px + 'px';
  contextMenu.style.top  = py + 'px';

  // Focus first item
  ctxFocusIndex = 0;
  requestAnimationFrame(() => { getCtxItems()[ctxFocusIndex]?.focus(); });
}

function hideContextMenu() {
  if (_ctxCleanup) { _ctxCleanup(); _ctxCleanup = null; }
  contextMenu.classList.add('hidden');
}

// Context menu keyboard navigation
contextMenu.addEventListener('keydown', (e) => {
  const items = getCtxItems();
  if (!items.length) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    ctxFocusIndex = (ctxFocusIndex + 1) % items.length;
    items[ctxFocusIndex].focus();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    ctxFocusIndex = (ctxFocusIndex - 1 + items.length) % items.length;
    items[ctxFocusIndex].focus();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    hideContextMenu();
    editor?.commands.focus();
  } else if (e.key === 'Enter' || e.key === ' ') {
    // Let the focused button's native click handle it
  }
});

document.getElementById('editor').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  showContextMenu(e.clientX, e.clientY);
});

// Also open context menu via keyboard: Shift+F10 or Apps key on focused editor
document.getElementById('editor').addEventListener('keydown', (e) => {
  if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
    e.preventDefault();
    const rect = document.getElementById('editor').getBoundingClientRect();
    showContextMenu(rect.left + 40, rect.top + 40);
  }
});

// Close on click anywhere else
document.addEventListener('click', (e) => {
  if (!contextMenu.contains(e.target)) hideContextMenu();
});

// Context menu actions
contextMenu.addEventListener('mousedown', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || !editor) return;
  e.preventDefault();
  hideContextMenu();
  const action = btn.dataset.action;
  if (action === 'insert-table') { showTableDialog(); }
  else { applyFormat(action); }
});

ctxOpenSpotlight.addEventListener('mousedown', (e) => {
  e.preventDefault();
  hideContextMenu();
  openSpotlight();
});

// Show/hide table-specific section in context menu based on cursor position
function updateContextMenuForTable() {
  const inTable = editor?.isActive('table') ?? false;
  const tableSection = document.getElementById('ctx-table-section');
  if (tableSection) tableSection.style.display = inTable ? '' : 'none';
}

// ============================================================
// MEDIA PASTE (audio, video, pdf, docx)
// ============================================================
document.getElementById('editor').addEventListener('paste', async (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.kind !== 'file') continue;
    const file = item.getAsFile();
    if (!file) continue;
    const mime = file.type;
    // Image
    if (mime.startsWith('image/')) {
      e.preventDefault();
      await uploadAndInsertImage(file);
      return;
    }
    // Audio
    if (mime.startsWith('audio/')) {
      e.preventDefault();
      await uploadAndInsertMedia(file);
      return;
    }
    // Video
    if (mime.startsWith('video/')) {
      e.preventDefault();
      await uploadAndInsertMedia(file);
      return;
    }
    // PDF or DOCX
    if (mime === 'application/pdf' ||
        mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        mime === 'application/msword') {
      e.preventDefault();
      await uploadAndInsertMedia(file);
      return;
    }
  }
});

// ============================================================
// DRAG & DROP (images, audio, video, pdf, docx)
// ============================================================
const editorArea = document.getElementById('editor-area');
let _dragCounter = 0; // track nested dragenter/dragleave pairs

editorArea.addEventListener('dragenter', (e) => {
  e.preventDefault();
  _dragCounter++;
  if (_dragCounter === 1) editorArea.classList.add('drop-active');
});

editorArea.addEventListener('dragleave', (e) => {
  _dragCounter--;
  if (_dragCounter <= 0) {
    _dragCounter = 0;
    editorArea.classList.remove('drop-active');
  }
});

editorArea.addEventListener('dragover', (e) => {
  e.preventDefault(); // required to allow drop
});

editorArea.addEventListener('drop', async (e) => {
  e.preventDefault();
  _dragCounter = 0;
  editorArea.classList.remove('drop-active');

  const files = e.dataTransfer?.files;
  if (!files || !files.length) return;

  for (const file of files) {
    const mime = file.type;
    if (mime.startsWith('image/')) {
      await uploadAndInsertImage(file);
    } else if (mime.startsWith('audio/') || mime.startsWith('video/')) {
      await uploadAndInsertMedia(file);
    } else if (
      mime === 'application/pdf' ||
      mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mime === 'application/msword'
    ) {
      await uploadAndInsertMedia(file);
    }
  }
});

async function uploadAndInsertMedia(file) {
  if (!authToken) { setStatusMsg('Sign in to upload media.', 3000); return; }
  const formData = new FormData();
  formData.append('file', file);
  showLoading();
  try {
    setStatusMsg('Uploading…');
    const res = await fetch('/api/upload/media', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || data.error) { setStatusMsg('Upload failed: ' + (data.error || 'Unknown'), 4000); return; }

    if (data.type === 'audio') {
      editor?.chain().focus().insertContent({
        type: 'audio',
        attrs: { src: data.url, title: data.name }
      }).run();
      setStatusMsg('Audio inserted.', 3000);
    } else if (data.type === 'video') {
      editor?.chain().focus().insertContent({
        type: 'video',
        attrs: { src: data.url, title: data.name }
      }).run();
      setStatusMsg('Video inserted.', 3000);
    } else if (data.type === 'pdf' || data.type === 'docx') {
      // Floating canvas element
      createFloat({
        type: data.type,
        url: data.url,
        name: data.name,
        convertedHtml: data.convertedHtml || null,
      });
      setStatusMsg(`${data.type.toUpperCase()} added as floating element.`, 3000);
    }
  } catch { setStatusMsg('Upload failed.', 4000); }
  finally { hideLoading(); }
}

// ============================================================
// FLOAT CANVAS (PDF / DOCX free-form floating elements)
// ============================================================
let floats = []; // array of { id, type, url, name, convertedHtml, x, y, w, h, rotation }
let activeFloatId = null;

function getFloatCanvas() {
  let canvas = document.getElementById('float-canvas');
  if (!canvas) {
    canvas = document.createElement('div');
    canvas.id = 'float-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:10;overflow:visible;';
    document.getElementById('editor-area').style.position = 'relative';
    document.getElementById('editor-area').appendChild(canvas);
  }
  return canvas;
}

function createFloat({ type, url, name, convertedHtml }) {
  const id = 'float_' + Date.now();
  const f = { id, type, url, name, convertedHtml, x: 40, y: 40, w: 420, h: 500, rotation: 0 };
  floats.push(f);
  renderFloat(f);
  isDirty = true;
}

function renderFloat(f) {
  const canvas = getFloatCanvas();
  let el = document.getElementById(f.id);
  if (el) el.remove();

  el = document.createElement('div');
  el.id = f.id;
  el.className = 'float-el';
  el.style.cssText = `
    position:absolute;
    left:${f.x}px; top:${f.y}px;
    width:${f.w}px; height:${f.h}px;
    transform:rotate(${f.rotation}deg);
    pointer-events:auto;
    z-index:${activeFloatId === f.id ? 20 : 10};
  `;

  // Inner content
  const inner = document.createElement('div');
  inner.className = 'float-inner';

  if (f.type === 'pdf') {
    inner.innerHTML = `<iframe src="${f.url}" style="width:100%;height:calc(100% - 28px);border:none;border-radius:4px;"></iframe>`;
  } else if (f.type === 'docx') {
    inner.innerHTML = `
      <div class="float-docx-content" style="overflow-y:auto;height:calc(100% - 28px);padding:10px;font-size:12px;line-height:1.6;">
        ${f.convertedHtml || '<em style="color:var(--text-muted)">DOCX preview not available</em>'}
      </div>`;
  }

  // Toolbar: filename + close
  const toolbar = document.createElement('div');
  toolbar.className = 'float-toolbar';
  toolbar.innerHTML = `
    <span class="float-name" title="${escapeHtml(f.name || '')}">${escapeHtml(f.name || f.type.toUpperCase())}</span>
    <button class="float-btn float-close" data-id="${f.id}" title="Remove">×</button>
  `;
  el.appendChild(toolbar);
  el.appendChild(inner);

  // Rotate handle
  const rotHandle = document.createElement('div');
  rotHandle.className = 'float-rot-handle';
  el.appendChild(rotHandle);

  // Resize handle (bottom-right)
  const resHandle = document.createElement('div');
  resHandle.className = 'float-res-handle';
  el.appendChild(resHandle);

  canvas.appendChild(el);

  // ─ DRAG (move)
  toolbar.addEventListener('mousedown', e => {
    if (e.target.classList.contains('float-close')) return;
    e.preventDefault();
    setActiveFloat(f.id);
    const ox = e.clientX - f.x, oy = e.clientY - f.y;
    const onMove = mv => {
      f.x = mv.clientX - ox;
      f.y = mv.clientY - oy;
      el.style.left = f.x + 'px';
      el.style.top  = f.y + 'px';
    };
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); isDirty = true; };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
  // Touch drag
  toolbar.addEventListener('touchstart', e => {
    if (e.target.classList.contains('float-close')) return;
    e.preventDefault();
    setActiveFloat(f.id);
    const t0 = e.touches[0];
    const ox = t0.clientX - f.x, oy = t0.clientY - f.y;
    const onMove = mv => {
      const t = mv.touches[0];
      f.x = t.clientX - ox;
      f.y = t.clientY - oy;
      el.style.left = f.x + 'px';
      el.style.top  = f.y + 'px';
    };
    const onUp = () => { document.removeEventListener('touchmove', onMove); document.removeEventListener('touchend', onUp); isDirty = true; };
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
  }, { passive: false });

  // ─ RESIZE (bottom-right)
  resHandle.addEventListener('mousedown', e => {
    e.preventDefault();
    e.stopPropagation();
    setActiveFloat(f.id);
    const sx = e.clientX, sy = e.clientY, sw = f.w, sh = f.h;
    const onMove = mv => {
      f.w = Math.max(200, sw + (mv.clientX - sx));
      f.h = Math.max(150, sh + (mv.clientY - sy));
      el.style.width  = f.w + 'px';
      el.style.height = f.h + 'px';
    };
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); isDirty = true; };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
  // Touch resize
  resHandle.addEventListener('touchstart', e => {
    e.preventDefault();
    e.stopPropagation();
    setActiveFloat(f.id);
    const t0 = e.touches[0];
    const sx = t0.clientX, sy = t0.clientY, sw = f.w, sh = f.h;
    const onMove = mv => {
      const t = mv.touches[0];
      f.w = Math.max(200, sw + (t.clientX - sx));
      f.h = Math.max(150, sh + (t.clientY - sy));
      el.style.width  = f.w + 'px';
      el.style.height = f.h + 'px';
    };
    const onUp = () => { document.removeEventListener('touchmove', onMove); document.removeEventListener('touchend', onUp); isDirty = true; };
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
  }, { passive: false });

  // ─ ROTATE (top handle)
  rotHandle.addEventListener('mousedown', e => {
    e.preventDefault();
    e.stopPropagation();
    setActiveFloat(f.id);
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    const onMove = mv => {
      const dx = mv.clientX - cx, dy = mv.clientY - cy;
      f.rotation = Math.round(Math.atan2(dx, -dy) * (180 / Math.PI));
      el.style.transform = `rotate(${f.rotation}deg)`;
    };
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); isDirty = true; };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  // ─ CLOSE
  el.querySelector('.float-close').addEventListener('click', () => {
    floats = floats.filter(x => x.id !== f.id);
    el.remove();
    isDirty = true;
  });

  // ─ SELECT on click
  el.addEventListener('mousedown', () => setActiveFloat(f.id));
}

function setActiveFloat(id) {
  activeFloatId = id;
  document.querySelectorAll('.float-el').forEach(el => {
    el.style.zIndex = el.id === id ? '20' : '10';
    el.classList.toggle('float-active', el.id === id);
  });
}

// Deselect float when clicking editor
document.getElementById('editor')?.addEventListener('mousedown', () => {
  activeFloatId = null;
  document.querySelectorAll('.float-el').forEach(el => { el.style.zIndex = '10'; el.classList.remove('float-active'); });
});

// ─ Serialize/deserialize floats alongside editor content
const _origGetEditorContent = () => editor.getHTML();
const _origSetEditorContent = (html) => editor.commands.setContent(html, false);

function getContentWithFloats() {
  return JSON.stringify({ html: editor.getHTML(), floats });
}

function setContentWithFloats(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.html !== undefined) {
      editor.commands.setContent(parsed.html, false);
      // Restore floats
      floats = parsed.floats || [];
      const canvas = getFloatCanvas();
      canvas.innerHTML = '';
      floats.forEach(f => renderFloat(f));
      return;
    }
  } catch { /* not JSON — plain HTML */ }
  editor.commands.setContent(raw, false);
  floats = [];
}


async function uploadAndInsertImage(file) {
  if (!authToken) { setStatusMsg('Sign in to upload images.'); return; }
  const formData = new FormData();
  formData.append('image', file);
  showLoading();
  try {
    setStatusMsg('Uploading image…');
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}` },
      body: formData,
    });
    const data = await res.json();
    if (data.url && editor) {
      editor.chain().focus().setImage({ src: data.url }).run();
      setStatusMsg('Image inserted.', 3000);
    } else {
      setStatusMsg('Upload failed: ' + (data.error || 'Unknown error'), 4000);
    }
  } catch {
    setStatusMsg('Upload failed.', 4000);
  } finally {
    hideLoading();
  }
}

// ============================================================
// FORMAT ACTIONS
// ============================================================
function applyFormat(action) {
  if (!editor) return;
  switch (action) {
    case 'bold':             editor.chain().focus().toggleBold().run(); break;
    case 'italic':           editor.chain().focus().toggleItalic().run(); break;
    case 'underline':        editor.chain().focus().toggleUnderline().run(); break;
    case 'strike':           editor.chain().focus().toggleStrike().run(); break;
    case 'h1':               editor.chain().focus().toggleHeading({ level: 1 }).run(); break;
    case 'h2':               editor.chain().focus().toggleHeading({ level: 2 }).run(); break;
    case 'h3':               editor.chain().focus().toggleHeading({ level: 3 }).run(); break;
    case 'bulletList':       editor.chain().focus().toggleBulletList().run(); break;
    case 'orderedList':      editor.chain().focus().toggleOrderedList().run(); break;
    case 'blockquote':       editor.chain().focus().toggleBlockquote().run(); break;
    case 'code':             editor.chain().focus().toggleCode().run(); break;
    case 'alignLeft':        editor.chain().focus().setTextAlign('left').run(); break;
    case 'alignCenter':      editor.chain().focus().setTextAlign('center').run(); break;
    case 'alignRight':       editor.chain().focus().setTextAlign('right').run(); break;
    case 'undo':             editor.chain().focus().undo().run(); break;
    case 'redo':             editor.chain().focus().redo().run(); break;
    case 'taskList':         editor.chain().focus().toggleTaskList().run(); break;
    // Table operations
    case 'table-add-row-before':    editor.chain().focus().addRowBefore().run(); break;
    case 'table-add-row-after':     editor.chain().focus().addRowAfter().run(); break;
    case 'table-add-col-before':    editor.chain().focus().addColumnBefore().run(); break;
    case 'table-add-col-after':     editor.chain().focus().addColumnAfter().run(); break;
    case 'table-delete-row':        editor.chain().focus().deleteRow().run(); break;
    case 'table-delete-col':        editor.chain().focus().deleteColumn().run(); break;
    case 'table-delete':            editor.chain().focus().deleteTable().run(); break;
    case 'table-toggle-header':     editor.chain().focus().toggleHeaderRow().run(); break;
  }
  updateFormatStatus();
}

// ============================================================
// TABLE INSERT
// ============================================================
function insertTable(rows, cols) {
  if (!editor) return;
  editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
  setStatusMsg(`Inserted ${rows}×${cols} table.`, 3000);
}

function showTableDialog() {
  showOverlay(`
    <h2>Insert Table</h2>
    <div class="auth-form">
      <p style="font-size:11px;color:var(--text-muted);margin-bottom:12px;">Hover the grid to pick a size, or enter manually below.</p>
      <div id="table-grid-picker" style="display:grid;grid-template-columns:repeat(8,26px);gap:3px;margin-bottom:16px;">
        ${Array.from({length:64},(_,i)=>{
          const r=Math.floor(i/8)+1, c=(i%8)+1;
          return `<div class="tg-cell" data-row="${r}" data-col="${c}" style="width:22px;height:22px;border:1px solid var(--border);border-radius:3px;cursor:pointer;transition:background 0.1s;" title="${r}×${c}"></div>`;
        }).join('')}
      </div>
      <div id="table-grid-label" style="font-size:11px;color:var(--text-muted);margin-bottom:12px;height:16px;"></div>
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:12px;">
        <label style="font-size:11px;color:var(--text-muted);">Rows</label>
        <input class="auth-input" type="number" id="tbl-rows" value="3" min="1" max="30" style="width:70px;padding:6px 8px;">
        <label style="font-size:11px;color:var(--text-muted);">Cols</label>
        <input class="auth-input" type="number" id="tbl-cols" value="3" min="1" max="20" style="width:70px;padding:6px 8px;">
      </div>
      <div class="auth-actions">
        <button class="btn btn-ghost" id="tbl-cancel">Cancel</button>
        <button class="btn btn-primary" id="tbl-insert">Insert</button>
      </div>
    </div>
  `);

  // Grid hover picker
  const cells = overlayContent.querySelectorAll('.tg-cell');
  const label = document.getElementById('table-grid-label');
  let hoverRow = 0, hoverCol = 0;

  cells.forEach(cell => {
    cell.addEventListener('mouseover', () => {
      hoverRow = +cell.dataset.row;
      hoverCol = +cell.dataset.col;
      label.textContent = `${hoverRow} × ${hoverCol}`;
      cells.forEach(c => {
        const r = +c.dataset.row, col = +c.dataset.col;
        c.style.background = (r <= hoverRow && col <= hoverCol) ? 'var(--accent-dim)' : '';
        c.style.borderColor = (r <= hoverRow && col <= hoverCol) ? 'var(--accent)' : 'var(--border)';
      });
      document.getElementById('tbl-rows').value = hoverRow;
      document.getElementById('tbl-cols').value = hoverCol;
    });
    cell.addEventListener('click', () => {
      hideOverlay();
      insertTable(hoverRow || 3, hoverCol || 3);
    });
  });

  document.getElementById('tbl-cancel').addEventListener('click', hideOverlay);
  document.getElementById('tbl-insert').addEventListener('click', () => {
    const r = Math.max(1, parseInt(document.getElementById('tbl-rows').value) || 3);
    const c = Math.max(1, parseInt(document.getElementById('tbl-cols').value) || 3);
    hideOverlay();
    insertTable(r, c);
  });
}

// ============================================================
// HELPERS
// ============================================================
let _statusTimeout = null;
function setStatusMsg(msg, duration = 0) {
  if (_statusTimeout) clearTimeout(_statusTimeout);
  statusHint.textContent = msg;
  statusHint.style.opacity = '0.8';
  if (duration > 0) {
    _statusTimeout = setTimeout(() => {
      statusHint.textContent = '›/ for commands';
      statusHint.style.opacity = '';
    }, duration);
  }
}

function getLocalJournals() { return JSON.parse(localStorage.getItem('localJournals') || '[]'); }
function saveLocalJournals(journals) { localStorage.setItem('localJournals', JSON.stringify(journals)); }
function getTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

async function apiFetch(url, options = {}) {
  if (!options.headers) options.headers = {};
  if (authToken) options.headers['Authorization'] = `Bearer ${authToken}`;
  showLoading();
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      let errMsg;
      try { errMsg = (await res.json()).error; } catch { errMsg = `Request failed: ${res.status}`; }
      throw new Error(errMsg);
    }
    return await res.json();
  } finally {
    hideLoading();
  }
}

// ============================================================
// JOURNAL LIST LOAD
// ============================================================
async function loadJournalList() {
  try {
    if (authToken) {
      const data = await apiFetch('/api/journals?limit=200');
      allJournals = data.journals || data;
    } else {
      allJournals = getLocalJournals().sort((a, b) => new Date(b.date) - new Date(a.date));
    }
  } catch (err) {
    console.error('Failed to load journal list:', err);
    allJournals = [];
  }
}

// ============================================================
// CRUD
// ============================================================
function newJournal() {
  guardAction(() => {
    currentJournalId = null;
    if (editor) editor.commands.setContent('', false);
    isDirty = false;
    updateWordCount();
    updateFormatStatus();
    updateSaveStatusMobile('', 'Ready');
    editor?.commands.focus();
  });
}

function loadJournal(journal) {
  currentJournalId = journal._id;
  if (editor) setContentWithFloats(journal.content || '');
  isDirty = false;
  updateWordCount();
  updateFormatStatus();
  updateSaveStatusMobile('saved', 'Loaded');
  updateMobTitle();
  if (isMobile()) { hideJournalListScreen(); updateMobSaveStatus('saved', '✓'); }
  hideOverlay();
  editor?.commands.focus();
  setStatusMsg(`Opened: ${journal.title || journal.date}`, 3000);
}

async function loadJournalById(id) {
  try {
    if (authToken && !id.startsWith('local_')) {
      const j = await apiFetch(`/api/journals/${id}`);
      loadJournal(j);
    } else {
      const j = getLocalJournals().find(j => j._id === id);
      if (j) loadJournal(j);
    }
  } catch {
    setStatusMsg('Failed to load journal.', 4000);
  }
}

async function saveJournal() {
  if (!editor) return;
  // Serialize editor + floats together
  const content = floats.length > 0 ? getContentWithFloats() : editor.getHTML();
  const rawText = editor.getText().trim();
  if (!rawText) return;

  const title = rawText.split('\n').find(l => l.trim())?.substring(0, 80) || 'Untitled';
  const date = getTodayString();

  updateSaveStatusMobile('saving', 'Saving…');

  try {
    if (authToken) {
      if (currentJournalId && !currentJournalId.startsWith('local_')) {
        await apiFetch(`/api/journals/${currentJournalId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, content }),
        });
      } else {
        const saved = await apiFetch('/api/journals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, content, date }),
        });
        currentJournalId = saved._id;
      }
    } else {
      let journals = getLocalJournals();
      if (currentJournalId) {
        const idx = journals.findIndex(j => j._id === currentJournalId);
        if (idx >= 0) journals[idx] = { ...journals[idx], title, content };
        else journals.push({ _id: currentJournalId, title, content, date });
      } else {
        currentJournalId = 'local_' + Date.now();
        journals.push({ _id: currentJournalId, title, content, date });
      }
      saveLocalJournals(journals);
    }

    isDirty = false;
    lastSavedAt = Date.now();
    updateSaveStatusMobile('saved', 'Saved ✓');
    await loadJournalList();
  } catch (err) {
    updateSaveStatusMobile('', 'Save failed');
    setStatusMsg('Save failed: ' + err.message, 5000);
  }
}

async function renameJournal(id, newTitle) {
  if (!id || !newTitle.trim()) return;

  // Find current journal data
  const journal = allJournals.find(j => j._id === id);
  if (!journal) return;

  // If renaming the currently open journal, use live editor content (don't lose unsaved work)
  const content = (id === currentJournalId && editor)
    ? editor.getHTML()
    : (journal.content || '');

  try {
    if (authToken && !id.startsWith('local_')) {
      await apiFetch(`/api/journals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim(), content }),
      });
    } else {
      const journals = getLocalJournals();
      const idx = journals.findIndex(j => j._id === id);
      if (idx >= 0) {
        journals[idx].title = newTitle.trim();
        journals[idx].content = content;
        saveLocalJournals(journals);
      }
    }
    // Mark as clean since we just saved
    if (id === currentJournalId) {
      isDirty = false;
      lastSavedAt = Date.now();
      updateSaveStatusMobile('saved', 'Saved ✓');
    }
    await loadJournalList();
    setStatusMsg(`Renamed to "${newTitle.trim()}"`, 3000);
  } catch (err) {
    setStatusMsg('Rename failed: ' + err.message, 4000);
  }
}

async function deleteJournal(id) {
  const targetId = id || currentJournalId;
  if (!targetId) return;
  const journal = allJournals.find(j => j._id === targetId);
  const title = journal?.title || 'Untitled';

  showConfirm(
    '✕',
    'Delete journal?',
    `"${title}" will be permanently deleted. This cannot be undone.`,
    async () => {
      try {
        if (authToken && !targetId.startsWith('local_')) {
          await apiFetch(`/api/journals/${targetId}`, { method: 'DELETE' });
        } else {
          let journals = getLocalJournals();
          journals = journals.filter(j => j._id !== targetId);
          saveLocalJournals(journals);
        }
        if (targetId === currentJournalId) {
          currentJournalId = null;
          if (editor) editor.commands.setContent('', false);
          isDirty = false;
          updateWordCount();
          updateSaveStatusMobile('', 'Deleted');
        }
        await loadJournalList();
        setStatusMsg('Journal deleted.', 3000);
      } catch (err) {
        setStatusMsg('Delete failed: ' + err.message, 4000);
      }
    }
  );
}

// ============================================================
// EXPORT
// ============================================================
function exportJournal(format) {
  if (!editor) return;
  const rawText = editor.getText();
  if (!rawText.trim()) { setStatusMsg('Nothing to export.', 3000); return; }

  const title = rawText.split('\n').find(l => l.trim()) || 'journal';
  const slug = title.substring(0, 30).replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  const date = getTodayString();
  const filename = `${date}-${slug}`;

  let content, mimeType, ext;
  if (format === 'txt') {
    content = rawText;
    mimeType = 'text/plain';
    ext = 'txt';
  } else {
    content = htmlToMarkdown(editor.getHTML());
    mimeType = 'text/markdown';
    ext = 'md';
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
  setStatusMsg(`Exported as .${ext}`, 3000);
}

function htmlToMarkdown(html) {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n')
    .replace(/<strong>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i>(.*?)<\/i>/gi, '*$1*')
    .replace(/<u>(.*?)<\/u>/gi, '$1')
    .replace(/<s>(.*?)<\/s>/gi, '~~$1~~')
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
    .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis, (_, c) => c.trim().split('\n').map(l => '> ' + l).join('\n') + '\n')
    .replace(/<ul[^>]*>(.*?)<\/ul>/gis, (_, c) => c.replace(/<li[^>]*>(.*?)<\/li>/gis, '- $1\n'))
    .replace(/<ol[^>]*>(.*?)<\/ol>/gis, (_, c) => { let i=0; return c.replace(/<li[^>]*>(.*?)<\/li>/gis, (_m, t) => `${++i}. ${t}\n`); })
    .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n').trim();
}

// ============================================================
// UNSAVED CHANGES GUARD
// ============================================================
function guardAction(action) {
  if (isDirty && editor && editor.getText().trim()) {
    showConfirm(
      '!',
      'Unsaved changes',
      'You have unsaved changes. What would you like to do?',
      action,
      {
        okLabel: 'Discard',
        cancelLabel: 'Cancel',
        thirdLabel: 'Save & Continue',
        onThird: async () => { await saveJournal(); action(); }
      }
    );
  } else {
    action();
  }
}

window.addEventListener('beforeunload', (e) => {
  if (isDirty && editor && editor.getText().trim()) {
    e.preventDefault();
    e.returnValue = 'You have unsaved changes.';
  }
});

// ============================================================
// CONFIRM DIALOG
// ============================================================
let _confirmTrapCleanup = null;

function showConfirm(icon, title, msg, onOk, opts = {}) {
  confirmIcon.textContent = icon || '';
  confirmTitle.textContent = title || '';
  confirmMsg.textContent = msg || '';

  const existingThird = document.getElementById('confirm-third');
  if (existingThird) existingThird.remove();

  confirmOk.textContent = opts.okLabel || 'Confirm';
  confirmCancel.textContent = opts.cancelLabel || 'Cancel';

  if (opts.thirdLabel && opts.onThird) {
    const thirdBtn = document.createElement('button');
    thirdBtn.id = 'confirm-third';
    thirdBtn.className = 'btn btn-primary';
    thirdBtn.textContent = opts.thirdLabel;
    thirdBtn.style.order = '3';
    confirmOk.parentElement.appendChild(thirdBtn);
    thirdBtn.addEventListener('click', () => {
      closeConfirm();
      opts.onThird();
    }, { once: true });
  }

  const handleOk     = () => { closeConfirm(); onOk(); };
  const handleCancel = () => closeConfirm();
  confirmOk.onclick = handleOk;
  confirmCancel.onclick = handleCancel;
  confirmOverlay.onclick = (e) => { if (e.target === confirmOverlay) handleCancel(); };

  // Keyboard: Escape = cancel
  const confirmBox = document.getElementById('confirm-box');
  function onConfirmKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); handleCancel(); }
  }
  confirmOverlay.classList.remove('hidden');
  confirmOverlay.addEventListener('keydown', onConfirmKey);

  // Focus Cancel first (safer for destructive actions) + trap focus
  if (_confirmTrapCleanup) _confirmTrapCleanup();
  _confirmTrapCleanup = trapFocus(confirmBox);
  requestAnimationFrame(() => confirmCancel.focus());

  // Stash cleanup
  const prevCleanup = _confirmTrapCleanup;
  _confirmTrapCleanup = () => {
    prevCleanup?.();
    confirmOverlay.removeEventListener('keydown', onConfirmKey);
  };
}

function closeConfirm() {
  confirmOverlay.classList.add('hidden');
  if (_confirmTrapCleanup) { _confirmTrapCleanup(); _confirmTrapCleanup = null; }
  editor?.commands.focus();
}

// ============================================================
// GENERIC OVERLAY
// ============================================================
let _overlayTrapCleanup = null;

function showOverlay(innerHtml) {
  overlayContent.innerHTML = innerHtml;
  overlay.classList.remove('hidden');
  // Set up focus trap
  if (_overlayTrapCleanup) _overlayTrapCleanup();
  _overlayTrapCleanup = trapFocus(overlayContent);
  // Escape closes
  function onEsc(e) { if (e.key === 'Escape') { e.stopPropagation(); hideOverlay(); } }
  overlay.addEventListener('keydown', onEsc);
  const prevCleanup = _overlayTrapCleanup;
  _overlayTrapCleanup = () => {
    prevCleanup?.();
    overlay.removeEventListener('keydown', onEsc);
  };
}

function hideOverlay() {
  overlay.classList.add('hidden');
  if (_overlayTrapCleanup) { _overlayTrapCleanup(); _overlayTrapCleanup = null; }
  editor?.commands.focus();
}
overlay.addEventListener('click', (e) => { if (e.target === overlay) hideOverlay(); });

// ============================================================
// HELP
// ============================================================
function showHelp() {
  showOverlay(`
    <h2>Help & Shortcuts</h2>
    <div class="help-section">
      <div class="help-section-title">Navigation</div>
      <div class="help-grid">
        <span class="kbd">&gt;/ then Enter</span><span class="help-desc">Open Command Palette</span>
        <span class="kbd">Ctrl+S</span><span class="help-desc">Save journal</span>
        <span class="kbd">Ctrl+N</span><span class="help-desc">New journal</span>
        <span class="kbd">Ctrl+O</span><span class="help-desc">List all journals</span>
        <span class="kbd">Right-click / Shift+F10</span><span class="help-desc">Formatting menu</span>
        <span class="kbd">↑↓ Arrow keys</span><span class="help-desc">Navigate menus &amp; lists</span>
        <span class="kbd">Enter</span><span class="help-desc">Confirm / select item</span>
        <span class="kbd">Tab / Shift+Tab</span><span class="help-desc">Cycle through buttons</span>
        <span class="kbd">Esc</span><span class="help-desc">Close menus / cancel</span>
      </div>
    </div>
    <div class="help-section">
      <div class="help-section-title">Formatting</div>
      <div class="help-grid">
        <span class="kbd">Ctrl+B</span><span class="help-desc">Bold</span>
        <span class="kbd">Ctrl+I</span><span class="help-desc">Italic</span>
        <span class="kbd">Ctrl+U</span><span class="help-desc">Underline</span>
        <span class="kbd"># Space</span><span class="help-desc">Heading 1</span>
        <span class="kbd">## Space</span><span class="help-desc">Heading 2</span>
        <span class="kbd">- Space</span><span class="help-desc">Bullet list</span>
        <span class="kbd">1. Space</span><span class="help-desc">Numbered list</span>
        <span class="kbd">&gt; Space</span><span class="help-desc">Blockquote</span>
        <span class="kbd">** text **</span><span class="help-desc">Bold (Markdown)</span>
        <span class="kbd">\` text \`</span><span class="help-desc">Inline code</span>
      </div>
    </div>
    <div class="help-section">
      <div class="help-section-title">Other</div>
      <div class="help-grid">
        <span class="kbd">Ctrl+Z</span><span class="help-desc">Undo</span>
        <span class="kbd">Ctrl+Shift+Z</span><span class="help-desc">Redo</span>
        <span class="kbd">Paste image</span><span class="help-desc">Upload & insert image</span>
      </div>
    </div>
  `);
}

// ============================================================
// SPOTLIGHT COMMANDS + JOURNAL SEARCH
// ============================================================

const COMMANDS = [
  // Journals
  { id: 'new',         label: 'New journal',            icon: '+',  section: 'Journals', shortcut: 'Ctrl+N' },
  { id: 'save',        label: 'Save journal',           icon: '↓',  section: 'Journals', shortcut: 'Ctrl+S' },
  { id: 'list',        label: 'All journals',           icon: '≡',  section: 'Journals', shortcut: 'Ctrl+O' },
  { id: 'rename',      label: 'Rename current journal', icon: '✎',  section: 'Journals', shortcut: '' },
  { id: 'delete',      label: 'Delete current journal', icon: '✕',  section: 'Journals', shortcut: '' },
  { id: 'export-md',   label: 'Export as Markdown',     icon: '↗',  section: 'Journals', shortcut: '' },
  { id: 'export-txt',  label: 'Export as plain text',   icon: '↗',  section: 'Journals', shortcut: '' },
  // App
  { id: 'theme',       label: 'Toggle dark / light',    icon: '◐',  section: 'App', shortcut: '' },
  { id: 'sync',        label: 'Sync local to cloud',    icon: '⟳',  section: 'App', shortcut: '' },
  { id: 'auth',        label: 'Sign In / Sign Up',      icon: '⌖',  section: 'App', shortcut: '' },
  { id: 'account',     label: 'Account settings',       icon: '⌖',  section: 'App', shortcut: '' },
  { id: 'help',        label: 'Help & shortcuts',       icon: '?',  section: 'App', shortcut: 'Ctrl+?' },
  // Insert
  { id: 'insert-table', label: 'Insert Table',           icon: '⊞',  section: 'Insert', shortcut: '' },
  { id: 'taskList',     label: 'Insert Checklist',       icon: '✓',  section: 'Insert', shortcut: '' },
  // Spotify
  { id: 'spotify-connect',      label: 'Connect Spotify',          icon: '♫',  section: 'Spotify', shortcut: '' },
  { id: 'spotify-disconnect',   label: 'Disconnect Spotify',       icon: '♫',  section: 'Spotify', shortcut: '' },
  { id: 'spotify-attach-song',  label: 'Attach current song',      icon: '♪',  section: 'Spotify', shortcut: '' },
  // Format
  { id: 'bold',        label: 'Format: Bold',           icon: 'B',  section: 'Format', shortcut: 'Ctrl+B' },
  { id: 'italic',      label: 'Format: Italic',         icon: 'I',  section: 'Format', shortcut: 'Ctrl+I' },
  { id: 'underline',   label: 'Format: Underline',      icon: 'U',  section: 'Format', shortcut: 'Ctrl+U' },
  { id: 'strike',      label: 'Format: Strikethrough',  icon: 'S',  section: 'Format', shortcut: '' },
  { id: 'h1',          label: 'Format: Heading 1',      icon: 'H1', section: 'Format', shortcut: '' },
  { id: 'h2',          label: 'Format: Heading 2',      icon: 'H2', section: 'Format', shortcut: '' },
  { id: 'h3',          label: 'Format: Heading 3',      icon: 'H3', section: 'Format', shortcut: '' },
  { id: 'bulletList',  label: 'Format: Bullet list',    icon: '—',  section: 'Format', shortcut: '' },
  { id: 'orderedList', label: 'Format: Ordered list',   icon: '1.', section: 'Format', shortcut: '' },
  { id: 'blockquote',  label: 'Format: Blockquote',     icon: '"',  section: 'Format', shortcut: '' },
  { id: 'undo',        label: 'Undo',                   icon: '↩',  section: 'Format', shortcut: 'Ctrl+Z' },
  { id: 'redo',        label: 'Redo',                   icon: '↪',  section: 'Format', shortcut: 'Ctrl+Shift+Z' },
];

function getCommandList() {
  const cmds = COMMANDS.filter(c => {
    if (c.id === 'auth')                return !authToken;
    if (c.id === 'account')             return !!authToken;
    if (c.id === 'sync')                return !authToken;
    if (c.id === 'rename')              return !!currentJournalId;
    if (c.id === 'delete')              return !!currentJournalId;
    if (c.id === 'spotify-connect')     return !isSpotifyConnected();
    if (c.id === 'spotify-disconnect')  return  isSpotifyConnected();
    if (c.id === 'spotify-attach-song') return  isSpotifyConnected();
    return true;
  });
  // Update auth label
  const authCmd = cmds.find(c => c.id === 'account');
  if (authCmd && currentUser) authCmd.label = `Account (${currentUser})`;
  // Update spotify label
  const spCmd = cmds.find(c => c.id === 'spotify-connect');
  if (spCmd) spCmd.label = 'Connect Spotify';
  const spDisCmd = cmds.find(c => c.id === 'spotify-disconnect');
  if (spDisCmd) spDisCmd.label = 'Disconnect Spotify';
  return cmds;
}

function openSpotlight() {
  spotlightOverlay.classList.remove('hidden');
  spotlightInput.value = '';
  spotlightIndex = 0;
  buildSpotlightItems('');
  renderSpotlight();
  spotlightInput.focus();
}

function closeSpotlight() {
  spotlightOverlay.classList.add('hidden');
  editor?.commands.focus();
}

// ── Tiered relevance scorer ────────────────────────────────────
// Returns a numeric score (higher = better) or null (no match).
// Tries tiers in priority order so the best quality match always wins.
function scoreMatch(query, text) {
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  if (!q) return 0;

  // T1 — Exact full match
  if (t === q) return 10000;

  // T2 — Label starts with query
  if (t.startsWith(q)) return 8000 - q.length;

  // Split into words for word-level checks
  const words = t.split(/[\s\-_/]+/).filter(Boolean);

  // T3 — Any word starts with query  ("jou" -> "New Journal")
  for (let i = 0; i < words.length; i++) {
    if (words[i].startsWith(q)) return 6000 - i * 50;
  }

  // T4 — Substring anywhere
  const subIdx = t.indexOf(q);
  if (subIdx !== -1) return 4000 - subIdx * 2;

  // T5 — Initialism / acronym match
  //       Each char of query matches the first char of successive words.
  //       "cs"  -> "Connect Spotify"
  //       "as"  -> "Attach current Song"  (skips non-matching words)
  //       "nj"  -> "New Journal"
  if (q.length >= 2) {
    let qi = 0;
    for (let wi = 0; wi < words.length && qi < q.length; wi++) {
      if (words[wi][0] === q[qi]) qi++;
    }
    if (qi === q.length) return 2800;
  }

  // T6 — Multi-word prefix: each query word matches start of some text word
  //       "con sp" -> "Connect Spotify"
  const qParts = q.split(/\s+/).filter(Boolean);
  if (qParts.length > 1) {
    const allMatch = qParts.every(qp => words.some(w => w.startsWith(qp)));
    if (allMatch) return 2400;
  }

  // T7 — Fuzzy subsequence (last resort, gated by minimum score)
  let qi2 = 0, score = 0, lastIdx = -1, run = 0;
  for (let ti = 0; ti < t.length && qi2 < q.length; ti++) {
    if (t[ti] !== q[qi2]) { run = 0; continue; }
    run++;
    score += 5 + run * 3;
    if (ti === 0 || /[\s\-_]/.test(t[ti - 1])) score += 10;
    if (lastIdx >= 0) score -= (ti - lastIdx - 1) * 1.5;
    lastIdx = ti;
    qi2++;
  }
  if (qi2 < q.length) return null; // chars not all found
  return score >= 25 ? score : null; // gate: suppress weak fuzzy matches
}

// Spotlight items = journal results (if query) + commands
function buildSpotlightItems(query) {
  const q = query.toLowerCase().trim();
  filteredItems = [];

  // Detect 'table NxM' or 'table N M' pattern
  const tableShorthand = q.match(/^table\s+(\d+)\s*[x\u00d7,]\s*(\d+)$/);
  if (tableShorthand) {
    const r = tableShorthand[1], c = tableShorthand[2];
    filteredItems.push({ type: 'section', label: 'Quick Insert' });
    filteredItems.push({ type: 'command', command: {
      id: `table-insert-${r}x${c}`,
      label: `Insert Table ${r}\u00d7${c}`,
      icon: '\u229e',
      shortcut: ''
    }});
    return;
  }

  if (q) {
    // ── Journal fuzzy search ──────────────────────────────────
    const scoredJournals = [];
    for (const j of allJournals) {
      // Score against title (primary) and a plain-text snippet of content (secondary)
      const titleScore  = scoreMatch(q, j.title || 'Untitled');
      const plainBody   = (j.content || '').replace(/<[^>]*>/g, ' ').slice(0, 400);
      const bodyScore   = scoreMatch(q, plainBody);
      const best = Math.max(titleScore ?? -Infinity, (bodyScore ?? -Infinity) * 0.6);
      if (best > -Infinity) scoredJournals.push({ j, score: best });
    }
    scoredJournals.sort((a, b) => b.score - a.score);
    if (scoredJournals.length > 0) {
      filteredItems.push({ type: 'section', label: 'Journals' });
      scoredJournals.slice(0, 8).forEach(({ j }) =>
        filteredItems.push({ type: 'journal', journal: j })
      );
    }

    // ── Command fuzzy search ──────────────────────────────────
    const scoredCmds = [];
    for (const c of getCommandList()) {
      const labelScore = scoreMatch(q, c.label);
      const idScore    = scoreMatch(q, c.id);
      const best = Math.max(labelScore ?? -Infinity, idScore ?? -Infinity);
      if (best > -Infinity) scoredCmds.push({ c, score: best });
    }
    scoredCmds.sort((a, b) => b.score - a.score);
    if (scoredCmds.length > 0) {
      filteredItems.push({ type: 'section', label: 'Commands' });
      scoredCmds.forEach(({ c }) =>
        filteredItems.push({ type: 'command', command: c })
      );
    }
  } else {
    // Empty query — show recents + all commands grouped
    if (allJournals.length > 0) {
      filteredItems.push({ type: 'section', label: 'Recent journals' });
      allJournals.slice(0, 6).forEach(j =>
        filteredItems.push({ type: 'journal', journal: j })
      );
    }
    let lastSection = null;
    getCommandList().forEach(c => {
      if (c.section !== lastSection) {
        filteredItems.push({ type: 'section', label: c.section });
        lastSection = c.section;
      }
      filteredItems.push({ type: 'command', command: c });
    });
  }
}

function getSelectableItems() {
  return filteredItems.filter(i => i.type !== 'section');
}

function renderSpotlight() {
  spotlightResults.innerHTML = '';
  if (getSelectableItems().length === 0) {
    spotlightResults.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:11px;">No results</div>';
    return;
  }

  let selectableIdx = 0;
  filteredItems.forEach((item) => {
    if (item.type === 'section') {
      const sec = document.createElement('div');
      sec.className = 'spotlight-section';
      sec.textContent = item.label;
      spotlightResults.appendChild(sec);
      return;
    }

    const myIdx = selectableIdx++;
    const el = document.createElement('div');
    el.className = 'spotlight-item' + (myIdx === spotlightIndex ? ' selected' : '');
    el.setAttribute('role', 'option');

    if (item.type === 'journal') {
      const j = item.journal;
      el.innerHTML = `
        <div class="spotlight-item-left">
          <span class="spotlight-item-icon">◈</span>
          <span class="spotlight-item-label">${escapeHtml(j.title || 'Untitled')}</span>
        </div>
        <span class="spotlight-item-meta">${j.date || ''}</span>
      `;
      el.addEventListener('mousedown', () => {
        closeSpotlight();
        guardAction(() => loadJournal(j));
      });
    } else {
      const c = item.command;
      el.innerHTML = `
        <div class="spotlight-item-left">
          <span class="spotlight-item-icon">${escapeHtml(c.icon || '')}</span>
          <span class="spotlight-item-label">${escapeHtml(c.label)}</span>
        </div>
        <span class="spotlight-item-meta">${escapeHtml(c.shortcut || '')}</span>
      `;
      el.addEventListener('mousedown', () => {
        executeSpotlightCommand(c.id);
      });
    }

    spotlightResults.appendChild(el);
    if (myIdx === spotlightIndex) el.scrollIntoView({ block: 'nearest' });
  });
}

function navigateSpotlight(dir) {
  const selectable = getSelectableItems();
  if (selectable.length === 0) return;
  spotlightIndex = (spotlightIndex + dir + selectable.length) % selectable.length;
  renderSpotlight();
}

function executeCurrentSpotlight() {
  const selectable = getSelectableItems();
  const item = selectable[spotlightIndex];
  if (!item) return;
  if (item.type === 'journal') {
    closeSpotlight();
    guardAction(() => loadJournal(item.journal));
  } else if (item.type === 'command') {
    executeSpotlightCommand(item.command.id);
  }
}

spotlightInput.addEventListener('input', e => {
  buildSpotlightItems(e.target.value);
  spotlightIndex = 0;
  renderSpotlight();
});

spotlightInput.addEventListener('keydown', e => {
  if (e.key === 'Escape')    { closeSpotlight(); e.preventDefault(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); navigateSpotlight(1); }
  else if (e.key === 'ArrowUp')   { e.preventDefault(); navigateSpotlight(-1); }
  else if (e.key === 'Enter')     { e.preventDefault(); executeCurrentSpotlight(); }
});

spotlightOverlay.addEventListener('click', e => { if (e.target === spotlightOverlay) closeSpotlight(); });

function executeSpotlightCommand(id) {
  closeSpotlight();
  // Handle table NxM shorthand IDs like 'table-insert-4x3'
  const tableMatch = id.match(/^table-insert-(\d+)x(\d+)$/);
  if (tableMatch) { insertTable(+tableMatch[1], +tableMatch[2]); return; }
  switch (id) {
    case 'new':           guardAction(newJournal); break;
    case 'save':          saveJournal(); break;
    case 'list':          showJournalListOverlay(); break;
    case 'rename':        showRenameDialog(); break;
    case 'delete':        deleteJournal(); break;
    case 'export-md':     exportJournal('md'); break;
    case 'export-txt':    exportJournal('txt'); break;
    case 'theme':         toggleTheme(); break;
    case 'sync':          syncLocalJournals(); break;
    case 'auth':          showAuthForm(); break;
    case 'account':       showAccountPanel(); break;
    case 'help':          showHelp(); break;
    case 'spotify-connect':      connectSpotify(); break;
    case 'spotify-disconnect':   disconnectSpotify(); break;
    case 'spotify-attach-song':  attachCurrentSong(); break;
    case 'insert-table':  showTableDialog(); break;
    default:              applyFormat(id); editor?.commands.focus(); break;
  }
}

// ============================================================
// RENAME DIALOG
// ============================================================
function showRenameDialog() {
  if (!currentJournalId) { setStatusMsg('No journal open.', 3000); return; }
  const journal = allJournals.find(j => j._id === currentJournalId);
  const currentTitle = journal?.title || '';

  showOverlay(`
    <h2>Rename Journal</h2>
    <div class="auth-form">
      <input class="auth-input" type="text" id="rename-input" placeholder="Journal title" value="${escapeHtml(currentTitle)}" autocomplete="off">
      <p class="auth-error" id="rename-error"></p>
      <div class="auth-actions">
        <button class="btn btn-ghost" id="rename-cancel">Cancel</button>
        <button class="btn btn-primary" id="rename-submit">Rename</button>
      </div>
    </div>
  `);

  const input = document.getElementById('rename-input');
  setTimeout(() => { input.focus(); input.select(); }, 60);

  document.getElementById('rename-cancel').addEventListener('click', hideOverlay);
  document.getElementById('rename-submit').addEventListener('click', async () => {
    const newTitle = input.value.trim();
    if (!newTitle) { document.getElementById('rename-error').textContent = 'Title cannot be empty.'; return; }
    hideOverlay();
    await renameJournal(currentJournalId, newTitle);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('rename-submit').click();
  });
}

// ============================================================
// JOURNAL LIST OVERLAY
// ============================================================
function showJournalListOverlay() {
  let html = `<h2>All Journals <span style="font-size:10px;color:var(--text-muted);font-weight:400;">${authToken ? '(cloud)' : '(local)'}</span></h2>`;
  if (!authToken) html += `<p style="font-size:11px;color:var(--accent);cursor:pointer;margin-bottom:12px;" id="jl-signin-link" tabindex="0">Sign in to sync to cloud →</p>`;
  html += `<div class="list-overlay-items" id="jl-list">`;
  if (allJournals.length === 0) {
    html += '<p style="color:var(--text-muted);font-size:12px;">No journals found. Start writing!</p>';
  }
  allJournals.forEach((j, i) => {
    const safeTitle = escapeHtml(j.title || 'Untitled');
    html += `<div class="list-overlay-item" data-id="${j._id}" tabindex="0" role="option" aria-label="${safeTitle}">
      <span class="list-overlay-date">${j.date || ''}</span>
      <span class="list-overlay-title">${safeTitle}</span>
    </div>`;
  });
  html += '</div>';
  showOverlay(html);

  const signinLink = document.getElementById('jl-signin-link');
  signinLink?.addEventListener('click', () => { hideOverlay(); showAuthForm(); });
  signinLink?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { hideOverlay(); showAuthForm(); } });

  const items = [...overlayContent.querySelectorAll('.list-overlay-item')];
  let jlFocusIndex = 0;

  function openSelected() {
    const item = items[jlFocusIndex];
    if (!item) return;
    hideOverlay();
    guardAction(() => loadJournalById(item.dataset.id));
  }

  items.forEach((item, idx) => {
    item.addEventListener('click', () => {
      hideOverlay();
      guardAction(() => loadJournalById(item.dataset.id));
    });
    item.addEventListener('focus', () => { jlFocusIndex = idx; });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); openSelected(); }
      else if (e.key === 'ArrowDown') {
        e.preventDefault();
        jlFocusIndex = Math.min(jlFocusIndex + 1, items.length - 1);
        items[jlFocusIndex].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        jlFocusIndex = Math.max(jlFocusIndex - 1, 0);
        items[jlFocusIndex].focus();
      }
    });
  });

  // Focus first item after the overlay sets up its own focus trap
  requestAnimationFrame(() => { items[0]?.focus(); });
}

// ============================================================
// AUTH
// ============================================================
function showAuthForm() {
  showOverlay(`
    <h2>Sign In / Sign Up</h2>
    <div class="auth-form">
      <input class="auth-input" type="email" id="auth-email" placeholder="Email address" autocomplete="email">
      <input class="auth-input" type="password" id="auth-password" placeholder="Password (min 8 chars)" autocomplete="current-password">
      <p class="auth-error" id="auth-error"></p>
      <div class="auth-actions">
        <button class="btn btn-primary" id="btn-login">Sign In</button>
        <button class="btn btn-secondary" id="btn-register">Sign Up</button>
      </div>
    </div>
  `);
  setTimeout(() => document.getElementById('auth-email')?.focus(), 60);
  document.getElementById('btn-login').addEventListener('click', () => submitAuth('login'));
  document.getElementById('btn-register').addEventListener('click', () => submitAuth('register'));
  // Enter on either input field submits
  ['auth-email', 'auth-password'].forEach(id => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submitAuth('login'); }
    });
  });
}

function showAccountPanel() {
  const spotifySection = isSpotifyConnected()
    ? `<div class="account-section">
        <div class="account-label">Spotify</div>
        <div class="account-actions">
          <button class="account-action-btn" id="acc-spotify-attach">
            <svg width="13" height="13" viewBox="0 0 168 168" fill="none"><circle cx="84" cy="84" r="84" fill="#1DB954"/><path d="M124.1 77.6c-26.6-15.8-70.5-17.3-95.9-9.6-4.1 1.2-8.4-1.1-9.6-5.2-1.2-4.1 1.1-8.4 5.2-9.6 29.1-8.8 77.6-7.1 108.1 11.1 3.6 2.1 4.8 6.8 2.7 10.5-2.2 3.6-6.9 4.8-10.5 2.8zm-1.1 29.4c-1.9 3.1-5.9 4-9 2.1-22.2-13.6-56-17.5-82.3-9.6-3.4 1-7-0.9-8-4.3-1-3.4 0.9-7 4.3-8C56.1 78.3 93 82.7 118.3 98c3.1 1.9 4.1 5.9 2.7 9zm-10.3 28.3c-1.5 2.5-4.8 3.3-7.3 1.8-19.4-11.9-43.8-14.5-72.5-7.9-2.8 0.6-5.5-1.1-6.1-3.9-0.6-2.8 1.1-5.5 3.9-6.1 31.4-7.2 58.4-4.1 80.2 9.2 2.5 1.5 3.3 4.7 1.8 6.9z" fill="white"/></svg>
            Attach current song
          </button>
          <button class="account-action-btn" id="acc-spotify-disconnect">
            <svg width="13" height="13" viewBox="0 0 168 168" fill="none"><circle cx="84" cy="84" r="84" fill="#1DB954"/><path d="M124.1 77.6c-26.6-15.8-70.5-17.3-95.9-9.6-4.1 1.2-8.4-1.1-9.6-5.2-1.2-4.1 1.1-8.4 5.2-9.6 29.1-8.8 77.6-7.1 108.1 11.1 3.6 2.1 4.8 6.8 2.7 10.5-2.2 3.6-6.9 4.8-10.5 2.8zm-1.1 29.4c-1.9 3.1-5.9 4-9 2.1-22.2-13.6-56-17.5-82.3-9.6-3.4 1-7-0.9-8-4.3-1-3.4 0.9-7 4.3-8C56.1 78.3 93 82.7 118.3 98c3.1 1.9 4.1 5.9 2.7 9zm-10.3 28.3c-1.5 2.5-4.8 3.3-7.3 1.8-19.4-11.9-43.8-14.5-72.5-7.9-2.8 0.6-5.5-1.1-6.1-3.9-0.6-2.8 1.1-5.5 3.9-6.1 31.4-7.2 58.4-4.1 80.2 9.2 2.5 1.5 3.3 4.7 1.8 6.9z" fill="white"/></svg>
            Disconnect Spotify
          </button>
        </div>
      </div>`
    : `<div class="account-section">
        <div class="account-label">Spotify</div>
        <div class="account-actions">
          <button class="account-action-btn" id="acc-spotify-connect">
            <svg width="13" height="13" viewBox="0 0 168 168" fill="none"><circle cx="84" cy="84" r="84" fill="#1DB954"/><path d="M124.1 77.6c-26.6-15.8-70.5-17.3-95.9-9.6-4.1 1.2-8.4-1.1-9.6-5.2-1.2-4.1 1.1-8.4 5.2-9.6 29.1-8.8 77.6-7.1 108.1 11.1 3.6 2.1 4.8 6.8 2.7 10.5-2.2 3.6-6.9 4.8-10.5 2.8zm-1.1 29.4c-1.9 3.1-5.9 4-9 2.1-22.2-13.6-56-17.5-82.3-9.6-3.4 1-7-0.9-8-4.3-1-3.4 0.9-7 4.3-8C56.1 78.3 93 82.7 118.3 98c3.1 1.9 4.1 5.9 2.7 9zm-10.3 28.3c-1.5 2.5-4.8 3.3-7.3 1.8-19.4-11.9-43.8-14.5-72.5-7.9-2.8 0.6-5.5-1.1-6.1-3.9-0.6-2.8 1.1-5.5 3.9-6.1 31.4-7.2 58.4-4.1 80.2 9.2 2.5 1.5 3.3 4.7 1.8 6.9z" fill="white"/></svg>
            Connect Spotify
          </button>
        </div>
      </div>`;

  showOverlay(`
    <h2>Account</h2>
    <p style="font-size:12px;color:var(--text-muted);margin-bottom:16px;">Signed in as <strong style="color:var(--text);">${escapeHtml(currentUser || '')}</strong></p>
    <div class="account-section">
      <div class="account-label">Actions</div>
      <div class="account-actions">
        <button class="account-action-btn" id="acc-sync">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M1 6.5A5.5 5.5 0 0110 1.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M12 6.5A5.5 5.5 0 013 11.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M8 1l2 1-1 2M5 12l-2-1 1-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Sync local journals to cloud
        </button>
        <button class="account-action-btn" id="acc-change-pw">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="2" y="5.5" width="9" height="7" rx="1" stroke="currentColor" stroke-width="1.3"/><path d="M4.5 5.5V4a2 2 0 014 0v1.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="6.5" cy="9" r="1" fill="currentColor"/></svg>
          Change password
        </button>
        <button class="account-action-btn" id="acc-signout">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M8.5 1h2a1 1 0 011 1v9a1 1 0 01-1 1h-2M5 4l3 2.5L5 9M8 6.5H1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Sign out
        </button>
        <button class="account-action-btn danger" id="acc-delete">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M1 3h11M4 3V1.5h5V3M5 6v4M8 6v4M2 3l.8 8.5h7.4L11 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Delete account & all data
        </button>
      </div>
    </div>
    ${spotifySection}
  `);
  document.getElementById('acc-sync').addEventListener('click', () => { hideOverlay(); syncLocalJournals(); });
  document.getElementById('acc-change-pw').addEventListener('click', showChangePassword);
  document.getElementById('acc-signout').addEventListener('click', signOut);
  document.getElementById('acc-delete').addEventListener('click', deleteAccount);
  document.getElementById('acc-spotify-connect')?.addEventListener('click', () => { hideOverlay(); connectSpotify(); });
  document.getElementById('acc-spotify-disconnect')?.addEventListener('click', () => { hideOverlay(); disconnectSpotify(); });
  document.getElementById('acc-spotify-attach')?.addEventListener('click', () => { hideOverlay(); attachCurrentSong(); });
}

function showChangePassword() {
  showOverlay(`
    <h2>Change Password</h2>
    <div class="auth-form">
      <input class="auth-input" type="password" id="cp-current" placeholder="Current password">
      <input class="auth-input" type="password" id="cp-new" placeholder="New password (min 8 chars)">
      <p class="auth-error" id="cp-error"></p>
      <div class="auth-actions">
        <button class="btn btn-ghost" id="cp-cancel">Cancel</button>
        <button class="btn btn-primary" id="cp-submit">Update</button>
      </div>
    </div>
  `);
  document.getElementById('cp-cancel').addEventListener('click', showAccountPanel);
  document.getElementById('cp-submit').addEventListener('click', async () => {
    const curr = document.getElementById('cp-current').value;
    const next = document.getElementById('cp-new').value;
    const errEl = document.getElementById('cp-error');
    if (!curr || !next) { errEl.textContent = 'Both fields required.'; return; }
    if (next.length < 8) { errEl.textContent = 'New password must be at least 8 characters.'; return; }
    try {
      await apiFetch('/api/auth/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: curr, newPassword: next }),
      });
      hideOverlay();
      setStatusMsg('Password updated.', 4000);
    } catch (err) { errEl.textContent = err.message; }
  });
}

async function submitAuth(action) {
  const email    = document.getElementById('auth-email')?.value.trim();
  const password = document.getElementById('auth-password')?.value;
  const errEl    = document.getElementById('auth-error');
  if (!email || !password) { errEl.textContent = 'Email and password required.'; return; }

  const btn = document.getElementById(action === 'login' ? 'btn-login' : 'btn-register');
  if (btn) { btn.disabled = true; btn.textContent = action === 'login' ? 'Signing in…' : 'Creating…'; }
  errEl.textContent = '';
  showLoading();

  try {
    const res = await fetch(`/api/auth/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Authentication failed');

    authToken   = data.token;
    currentUser = data.email;
    localStorage.setItem('authToken', authToken);
    localStorage.setItem('currentUser', currentUser);
    hideOverlay();
    setStatusMsg(`Welcome, ${currentUser}!`, 4000);
    await syncLocalJournals(true);
    await loadJournalList();
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
    if (btn) { btn.disabled = false; btn.textContent = action === 'login' ? 'Sign In' : 'Sign Up'; }
  } finally {
    hideLoading();
  }
}

function signOut() {
  localStorage.removeItem('authToken');
  localStorage.removeItem('currentUser');
  authToken   = null;
  currentUser = null;
  hideOverlay();
  allJournals = getLocalJournals();
  setStatusMsg('Signed out. Using local storage.', 4000);
  newJournal();
}

function deleteAccount() {
  hideOverlay();
  showConfirm(
    '!', 'Delete your account?',
    'This will permanently delete your account and ALL cloud journals. This cannot be undone.',
    async () => {
      try {
        await apiFetch('/api/users/me', { method: 'DELETE' });
        signOut();
        setStatusMsg('Account deleted.', 5000);
      } catch (err) { setStatusMsg('Failed to delete account: ' + err.message, 5000); }
    },
    { okLabel: 'Delete Everything' }
  );
}

async function syncLocalJournals(silent = false) {
  if (!authToken) { if (!silent) setStatusMsg('Sign in first to sync.', 3000); return; }
  const locals = getLocalJournals();
  if (locals.length === 0) { if (!silent) setStatusMsg('No local journals to sync.', 3000); return; }
  if (!silent) setStatusMsg('Syncing to cloud…');
  try {
    const res = await apiFetch('/api/journals/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ journals: locals }),
    });
    saveLocalJournals([]);
    if (!silent) setStatusMsg(`Sync complete. ${res.added} entries uploaded.`, 4000);
    await loadJournalList();
  } catch { if (!silent) setStatusMsg('Sync failed.', 4000); }
}

// ============================================================
// UTILITY
// ============================================================
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}



// ============================================================
// MOBILE DETECTION
// ============================================================
const isMobile = () => window.matchMedia('(max-width: 767px)').matches;

// ============================================================
// MOBILE SAVE STATUS
// ============================================================
function updateMobSaveStatus(state, text) {
  const el = document.getElementById('mob-save-status');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'mob-save-status' + (state ? ' ' + state : '');
}

// ============================================================
// MOBILE TOOLBAR — active state sync
// ============================================================
function updateMobileToolbar() {
  if (!isMobile() || !editor) return;
  document.querySelectorAll('.mob-fmt-btn[data-action]').forEach(btn => {
    const action = btn.dataset.action;
    let active = false;
    switch (action) {
      case 'bold':        active = editor.isActive('bold'); break;
      case 'italic':      active = editor.isActive('italic'); break;
      case 'underline':   active = editor.isActive('underline'); break;
      case 'strike':      active = editor.isActive('strike'); break;
      case 'h1':          active = editor.isActive('heading', { level: 1 }); break;
      case 'h2':          active = editor.isActive('heading', { level: 2 }); break;
      case 'h3':          active = editor.isActive('heading', { level: 3 }); break;
      case 'bulletList':  active = editor.isActive('bulletList'); break;
      case 'orderedList': active = editor.isActive('orderedList'); break;
      case 'taskList':    active = editor.isActive('taskList'); break;
      case 'blockquote':  active = editor.isActive('blockquote'); break;
      case 'code':        active = editor.isActive('code'); break;
    }
    btn.classList.toggle('active', active);
  });
}

document.getElementById('mobile-toolbar')?.addEventListener('click', e => {
  const btn = e.target.closest('.mob-fmt-btn[data-action]');
  if (!btn || !editor) return;
  applyFormat(btn.dataset.action);
  updateMobileToolbar();
});

// ============================================================
// KEYBOARD-ABOVE BEHAVIOR (toolbar above OS keyboard)
// ============================================================
if (window.visualViewport) {
  const toolbar = document.getElementById('mobile-toolbar');
  const updateToolbarPos = () => {
    if (!toolbar || !isMobile()) return;
    const offset = window.innerHeight - window.visualViewport.offsetTop - window.visualViewport.height;
    toolbar.style.transform = offset > 0 ? `translateY(-${offset}px)` : '';
  };
  window.visualViewport.addEventListener('resize', updateToolbarPos);
  window.visualViewport.addEventListener('scroll', updateToolbarPos);
}

// ============================================================
// MOBILE TOP BAR TITLE
// ============================================================
function updateMobTitle() {
  const el = document.getElementById('mob-title');
  if (!el) return;
  if (!currentJournalId) { el.textContent = 'New Journal'; return; }
  const j = allJournals.find(j => j._id === currentJournalId);
  el.textContent = j?.title || 'Untitled';
}

document.getElementById('mob-title')?.addEventListener('click', () => {
  if (!isMobile()) return;
  showMobRename();
});
document.getElementById('mob-title')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') showMobRename();
});

function showMobRename() {
  if (!currentJournalId) { return; }
  const j = allJournals.find(j => j._id === currentJournalId);
  const current = j?.title || '';
  showMobSheet('Rename Journal', [
    { label: 'Cancel', className: 'cancel' }
  ], null);
  // Replace sheet content with an inline input
  const inner = document.getElementById('mob-action-sheet-inner');
  inner.innerHTML = `
    <div class="mob-sheet-title">Rename Journal</div>
    <div style="padding: 0 16px 12px;">
      <input id="mob-rename-inp" type="text" value="${escapeHtml(current)}"
        style="width:100%;box-sizing:border-box;background:var(--surface-2);border:1px solid var(--accent);
               border-radius:8px;padding:10px 12px;font-size:14px;color:var(--text);
               font-family:'JetBrains Mono',monospace;outline:none;">
    </div>
    <button class="mob-sheet-btn" id="mob-rename-ok">Rename</button>
    <button class="mob-sheet-btn cancel" id="mob-rename-cancel">Cancel</button>
  `;
  const inp = document.getElementById('mob-rename-inp');
  setTimeout(() => { inp.focus(); inp.select(); }, 80);
  document.getElementById('mob-rename-ok').addEventListener('click', async () => {
    const val = inp.value.trim();
    hideMobSheet();
    if (val) await renameJournal(currentJournalId, val);
    updateMobTitle();
  });
  document.getElementById('mob-rename-cancel').addEventListener('click', hideMobSheet);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('mob-rename-ok').click(); });
}

// ============================================================
// SPOTIFY
// ============================================================
function connectSpotify() {
  if (isMobile()) {
    // Mobile browsers block popups — do a full-page redirect instead.
    // Save first so no work is lost when the page navigates away.
    const doRedirect = () => { window.location.href = '/api/spotify/auth'; };
    if (isDirty && editor && editor.getText().trim()) {
      saveJournal().then(doRedirect);
    } else {
      doRedirect();
    }
    return;
  }

  // Desktop: open a small popup so the user stays on the page
  const w = 480, h = 640;
  const left = Math.round(window.screenX + (window.outerWidth  - w) / 2);
  const top  = Math.round(window.screenY + (window.outerHeight - h) / 2);
  const popup = window.open(
    '/api/spotify/auth',
    'spotify-auth',
    `width=${w},height=${h},left=${left},top=${top},toolbar=no,menubar=no,status=no`
  );
  if (!popup) {
    // Popup was blocked even on desktop — fall back to redirect
    window.location.href = '/api/spotify/auth';
    return;
  }

  // Listen for the postMessage sent by the callback page
  function onSpotifyMessage(e) {
    if (e.origin !== window.location.origin) return;
    if (!e.data || e.data.type !== 'spotify-auth') return;
    window.removeEventListener('message', onSpotifyMessage);
    saveSpotifyTokens(e.data);
    setStatusMsg('✓ Spotify connected!', 4000);
    try { popup.close(); } catch {}
  }
  window.addEventListener('message', onSpotifyMessage);

  // Clean up listener if user closes popup manually without completing
  const watchClose = setInterval(() => {
    if (popup.closed) {
      clearInterval(watchClose);
      window.removeEventListener('message', onSpotifyMessage);
    }
  }, 500);
}

function disconnectSpotify() {
  clearSpotifyTokens();
  setStatusMsg('Spotify disconnected.', 3000);
}

async function attachCurrentSong() {
  if (!isSpotifyConnected()) {
    const hint = isMobile() ? 'Type >/ in the editor → Connect Spotify.' : '›/ → Connect Spotify.';
    setStatusMsg('Connect Spotify first. ' + hint, 4000);
    return;
  }
  setStatusMsg('Fetching current track…');
  showLoading();
  try {
    const res = await fetch('/api/spotify/now-playing', {
      headers: { 'x-spotify-token': spotifyToken },
    });
    if (res.status === 401) {
      clearSpotifyTokens();
      setStatusMsg('Spotify session expired. Please reconnect.', 5000);
      return;
    }
    const data = await res.json();
    if (!data.playing || !data.trackId) {
      setStatusMsg('Nothing is playing on Spotify right now.', 4000);
      return;
    }
    editor?.chain().focus().insertContent({
      type: 'spotify',
      attrs: {
        trackId:    data.trackId,
        trackName:  data.trackName,
        artistName: data.artistName,
        albumArt:   data.albumArt,
        trackUrl:   data.trackUrl,
      },
    }).run();
    isDirty = true;
    setStatusMsg(`♪ Attached: ${data.trackName} — ${data.artistName}`, 5000);
  } catch (err) {
    setStatusMsg('Failed to fetch track: ' + err.message, 4000);
  } finally {
    hideLoading();
  }
}

// Handle Spotify OAuth callback: clean up any leftover URL hash
function handleSpotifyHashCallback() {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}


// ============================================================
// MOBILE ACTION SHEET
// ============================================================
const mobActionSheet     = document.getElementById('mob-action-sheet');
const mobActionBackdrop  = document.getElementById('mob-action-sheet-backdrop');
const mobActionTitle     = document.getElementById('mob-action-sheet-title');
const mobActionBtns      = document.getElementById('mob-action-sheet-btns');

function showMobSheet(title, buttons, onCancel) {
  if (!mobActionSheet) return;
  mobActionTitle.textContent = title || '';
  mobActionBtns.innerHTML = '';
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'mob-sheet-btn' + (b.className ? ' ' + b.className : '');
    btn.textContent = b.label;
    btn.addEventListener('click', () => {
      hideMobSheet();
      b.action?.();
    });
    mobActionBtns.appendChild(btn);
  });
  mobActionSheet.classList.remove('hidden');
  mobActionSheet.classList.add('visible');
  mobActionBackdrop.classList.remove('hidden');
}

function hideMobSheet() {
  if (!mobActionSheet) return;
  mobActionSheet.classList.remove('visible');
  mobActionSheet.classList.add('hidden');
  mobActionBackdrop.classList.add('hidden');
}

mobActionBackdrop?.addEventListener('click', hideMobSheet);

// ============================================================
// MOBILE BACK BUTTON
// ============================================================
document.getElementById('mob-back')?.addEventListener('click', () => {
  guardAction(() => showJournalListScreen());
});

// ============================================================
// JOURNAL LIST SCREEN (mobile home)
// ============================================================
let _jlsLongPressTimer = null;

function showJournalListScreen() {
  const screen = document.getElementById('journal-list-screen');
  if (!screen) return;
  screen.classList.remove('hidden');
  renderJournalGrid(allJournals);
  // Wire search
  const searchEl = document.getElementById('jls-search');
  if (searchEl) {
    searchEl.value = '';
    searchEl.oninput = () => {
      const q = searchEl.value.toLowerCase().trim();
      const filtered = q
        ? allJournals.filter(j =>
            (j.title || '').toLowerCase().includes(q) ||
            (j.content || '').replace(/<[^>]*>/g, ' ').toLowerCase().includes(q))
        : allJournals;
      renderJournalGrid(filtered, q);
    };
  }
}

function hideJournalListScreen() {
  document.getElementById('journal-list-screen')?.classList.add('hidden');
}

function renderJournalGrid(journals, query = '') {
  const grid = document.getElementById('jls-grid');
  if (!grid) return;
  grid.innerHTML = '';

  // New Journal card (always first)
  const newCard = document.createElement('div');
  newCard.className = 'jls-card jls-card-new';
  newCard.setAttribute('role', 'button');
  newCard.setAttribute('tabindex', '0');
  newCard.setAttribute('aria-label', 'New journal');
  newCard.innerHTML = `<div class="jls-card-plus">+</div><div class="jls-card-label">New Journal</div>`;
  newCard.addEventListener('click', () => { hideJournalListScreen(); guardAction(newJournal); });
  newCard.addEventListener('keydown', e => { if (e.key === 'Enter') newCard.click(); });
  grid.appendChild(newCard);

  if (journals.length === 0 && query) {
    const empty = document.createElement('div');
    empty.style.cssText = 'grid-column:1/-1;padding:24px;text-align:center;color:var(--text-muted);font-size:12px;';
    empty.textContent = 'No journals match your search.';
    grid.appendChild(empty);
    return;
  }

  journals.forEach(j => {
    const card = document.createElement('div');
    card.className = 'jls-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', j.title || 'Untitled');

    const preview = (j.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 120);
    card.innerHTML = `
      <div class="jls-card-title">${escapeHtml(j.title || 'Untitled')}</div>
      <div class="jls-card-date">${j.date || ''}</div>
      ${preview ? `<div class="jls-card-preview">${escapeHtml(preview)}</div>` : ''}
    `;

    // Tap → open
    card.addEventListener('click', () => {
      clearTimeout(_jlsLongPressTimer);
      hideJournalListScreen();
      guardAction(() => loadJournal(j));
    });
    card.addEventListener('keydown', e => { if (e.key === 'Enter') card.click(); });

    // Long-press → action sheet
    card.addEventListener('pointerdown', () => {
      _jlsLongPressTimer = setTimeout(() => {
        showJournalCardSheet(j);
      }, 500);
    });
    card.addEventListener('pointerup',    () => clearTimeout(_jlsLongPressTimer));
    card.addEventListener('pointercancel',() => clearTimeout(_jlsLongPressTimer));
    card.addEventListener('pointermove',  () => clearTimeout(_jlsLongPressTimer));

    grid.appendChild(card);
  });
}

function showJournalCardSheet(j) {
  showMobSheet(j.title || 'Untitled', [
    {
      label: 'Open',
      action: () => { hideJournalListScreen(); guardAction(() => loadJournal(j)); }
    },
    {
      label: 'Rename',
      action: () => {
        // Need to first open the journal to rename it
        currentJournalId = j._id;
        showMobSheet('Rename: ' + (j.title || 'Untitled'), [
          { label: 'Cancel', className: 'cancel' }
        ]);
        const inner = document.getElementById('mob-action-sheet-inner');
        inner.innerHTML = `
          <div class="mob-sheet-title">Rename</div>
          <div style="padding:0 16px 12px;">
            <input id="jls-rename-inp" type="text" value="${escapeHtml(j.title || '')}"
              style="width:100%;box-sizing:border-box;background:var(--surface-2);border:1px solid var(--accent);
                     border-radius:8px;padding:10px 12px;font-size:14px;color:var(--text);
                     font-family:'JetBrains Mono',monospace;outline:none;">
          </div>
          <button class="mob-sheet-btn" id="jls-rename-ok">Rename</button>
          <button class="mob-sheet-btn cancel" id="jls-rename-cancel">Cancel</button>
        `;
        const inp = document.getElementById('jls-rename-inp');
        setTimeout(() => { inp.focus(); inp.select(); }, 80);
        document.getElementById('jls-rename-ok').addEventListener('click', async () => {
          const val = inp.value.trim();
          hideMobSheet();
          if (val) { await renameJournal(j._id, val); renderJournalGrid(allJournals); }
        });
        document.getElementById('jls-rename-cancel').addEventListener('click', hideMobSheet);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('jls-rename-ok').click(); });
      }
    },
    {
      label: 'Delete',
      className: 'danger',
      action: () => deleteJournal(j._id)
    },
    { label: 'Cancel', className: 'cancel' }
  ]);
}

// JLS buttons
document.getElementById('jls-theme')?.addEventListener('click', toggleTheme);
document.getElementById('jls-account')?.addEventListener('click', () => {
  hideMobSheet();
  if (authToken) showAccountPanel(); else showAuthForm();
});

// ============================================================
// HOOK MOBILE UPDATE INTO SAVE/LOAD
// ============================================================
const _origUpdateSaveStatus = updateSaveStatus;
// Patch save status to also update mobile
const _origSave = saveJournal;
const _origLoad = loadJournal;

// After save: update mobile title & status
const _patchedOnUpdate = () => {
  updateMobTitle();
  if (isMobile()) updateMobSaveStatus('dirty', '●');
};
// Wire into editor onUpdate (already fires isDirty=true)
editor.on('update', () => {
  if (isMobile()) updateMobSaveStatus('dirty', '●');
  updateMobileToolbar();
});
editor.on('selectionUpdate', updateMobileToolbar);

// Patch updateSaveStatus to also update mobile
window._origUpdateSaveStatus = updateSaveStatus;
// Override (we can't re-assign a const, so we just call it from named wrapper)
function updateSaveStatusMobile(state, text) {
  updateSaveStatus(state, text);
  if (!isMobile()) return;
  if (state === 'saving') updateMobSaveStatus('saving', '⟳');
  else if (state === 'saved') updateMobSaveStatus('saved', '✓');
  else updateMobSaveStatus('', '');
}

// ============================================================
// GLOBAL KEYBOARD SHORTCUTS
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!contextMenu.classList.contains('hidden')) { hideContextMenu(); editor?.commands.focus(); return; }
    if (!spotlightOverlay.classList.contains('hidden')) { closeSpotlight(); return; }
    if (!confirmOverlay.classList.contains('hidden')) { closeConfirm(); return; }
    if (!overlay.classList.contains('hidden')) { hideOverlay(); return; }
  }

  const ctrl = e.ctrlKey || e.metaKey;
  if (!ctrl) return;
  const key = e.key.toLowerCase();

  // Don't intercept when typing in form fields (outside editor)
  const tag = document.activeElement?.tagName;
  if (['INPUT', 'TEXTAREA'].includes(tag) && !document.activeElement.closest('#editor')) return;

  if (key === 's') { e.preventDefault(); saveJournal(); }
  else if (key === 'n') { e.preventDefault(); guardAction(newJournal); }
  else if (key === 'o') { e.preventDefault(); isMobile() ? showJournalListScreen() : showJournalListOverlay(); }
  else if (key === '/') { e.preventDefault(); openSpotlight(); }
  else if (key === 'm') {
    e.preventDefault();
    const recent = allJournals[0];
    if (recent) guardAction(() => loadJournal(recent));
    else setStatusMsg('No journals yet.', 3000);
  }
});

// ============================================================
// AUTOSAVE (2s debounce after last change)
// ============================================================
let _autosaveTimer = null;
editor.on('update', () => {
  if (_autosaveTimer) clearTimeout(_autosaveTimer);
  _autosaveTimer = setTimeout(() => {
    if (isDirty && editor && editor.getText().trim()) saveJournal();
  }, 2000);
});

// ============================================================
// INIT
// ============================================================
(async () => {
  updateWordCount();
  updateFormatStatus();
  handleSpotifyHashCallback();
  await loadJournalList();

  if (isMobile()) {
    // Mobile: start on journal list or last open journal
    updateMobTitle();
    updateMobileToolbar();
    if (!currentJournalId && allJournals.length > 0) {
      showJournalListScreen();
    } else if (!currentJournalId) {
      showJournalListScreen();
    } else {
      // Had a journal open — go straight to editor
      hideJournalListScreen();
    }
  } else {
    setStatusMsg('›/ for commands');
  }
})();
