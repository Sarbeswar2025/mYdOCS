# MyDocs - File Management App

A simple full-stack web application for uploading and managing files (PDFs, images, audio, video, documents) without authentication.

## Features

- 📁 Upload any type of file with progress bar
- 📄 View files in clean grid/list format
- 👁️ Preview PDFs and images in browser
- 🎵 Play audio/video files directly
- 📤 Download and share files via unique links
- 🗑️ Delete files

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open your browser and go to:**
   ```
   http://localhost:3000
   ```

## Development

To run in development mode with auto-reload:
```bash
npm run dev
```

## Tech Stack

- **Backend:** Node.js, Express, Multer
- **Frontend:** HTML, CSS (Tailwind), JavaScript
- **Storage:** Local file system with JSON metadata

## File Structure

```
MyDocs/
├── backend/
│   └── server.js          # Express server
├── frontend/
│   ├── index.html         # Main UI
│   ├── style.css          # Styles
│   └── script.js          # Frontend logic
├── uploads/               # File storage
├── package.json           # Dependencies
└── README.md             # This file
```

## API Endpoints

- `GET /api/files` - List all files
- `POST /api/upload` - Upload file
- `GET /api/download/:id` - Download file
- `GET /api/share/:shareId` - Access shared file
- `DELETE /api/delete/:id` - Delete file

No authentication required - perfect for personal use!