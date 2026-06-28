# journal

A minimal personal journaling app. Just write.

## Stack

- **Frontend** — Vanilla HTML/CSS/JS with [Tiptap](https://tiptap.dev/) (ProseMirror-based rich text editor)
- **Backend** — Node.js + Express
- **Database** — MongoDB (via Mongoose)
- **Auth** — JWT (bcrypt password hashing)
- **File uploads** — Multer (images, audio, video, PDF, DOCX)

## Features

- Rich text editing (bold, italic, headings, lists, blockquotes, tables, checklists)
- Spotlight command palette (`>/` or `>?`)
- Drag & drop file insertion
- Spotify integration (attach currently playing song)
- Zero-animation, highly-optimized minimalist UI
- Dark / light theme
- Cloud sync with JWT auth
- Export as Markdown or plain text
- Mobile-friendly with bottom toolbar

## Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd journal/server
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```env
DB_URI=your_mongodb_connection_string
PORT=3000
JWT_SECRET=your_jwt_secret
ENCRYPTION_KEY=your_encryption_key
ALLOWED_ORIGIN=https://your-production-domain.com
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=https://your-production-domain.com/spotify/callback
```

*Note: In production, the app will refuse to start if `JWT_SECRET`, `ENCRYPTION_KEY`, or `DB_URI` are missing to prevent insecure fallbacks.*

### 3. Run

```bash
cd server
npm run dev
```

Then open `client/index.html` in a browser, or serve it statically via the Express server.

## Project Structure

```
journal/
├── client/
│   ├── index.html
│   ├── app.js
│   └── style.css
├── server/
│   ├── server.js
│   ├── models/
│   ├── uploads/
│   └── package.json
└── .env
```
