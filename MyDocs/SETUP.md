# MyDocs - Setup and Usage Guide

## Quick Setup

### 1. Install Node.js
Make sure you have Node.js installed (version 14 or higher).
Download from: https://nodejs.org/

### 2. Install Dependencies
```bash
npm install
```

### 3. Start the Server
```bash
npm start
```

### 4. Access the Application
Open your browser and go to: http://localhost:3000

## Features Walkthrough

### 📤 File Upload
- **Drag & Drop**: Drag files directly onto the upload area
- **Browse**: Click "Browse Files" to select files
- **Progress**: Real-time upload progress with percentage
- **Multi-file**: Upload multiple files at once
- **File Types**: Supports all file types (PDFs, images, videos, audio, documents, etc.)
- **Size Limit**: 100MB per file

### 📁 File Management
- **Grid View**: Visual grid layout with file icons
- **List View**: Compact list layout with file details
- **File Info**: Shows filename, size, upload date
- **Search**: Quick visual identification with color-coded icons

### 👁️ File Preview
- **Images**: Full preview in modal with zoom
- **PDFs**: Embedded PDF viewer
- **Videos**: Built-in video player with controls
- **Audio**: Audio player with controls
- **Other Files**: Shows file info with download option

### 🔗 File Operations
- **Download**: Direct download of original file
- **Share**: Generate unique public sharing links
- **Delete**: Remove files with confirmation
- **Context Menu**: Right-click for quick actions

### 📱 Responsive Design
- Mobile-friendly interface
- Touch-friendly buttons
- Responsive grid layouts
- Optimized for all screen sizes

## File Structure
```
MyDocs/
├── backend/
│   └── server.js           # Express server with all API endpoints
├── frontend/
│   ├── index.html          # Main application UI
│   ├── style.css           # Custom styles and animations
│   └── script.js           # Frontend JavaScript logic
├── uploads/                # File storage directory
├── files-metadata.json     # File metadata database
├── package.json            # Node.js dependencies
└── README.md              # This documentation
```

## API Endpoints

### File Operations
- `GET /api/files` - List all uploaded files
- `POST /api/upload` - Upload new file(s)
- `GET /api/file/:id` - Stream file for preview
- `GET /api/download/:id` - Download file
- `DELETE /api/delete/:id` - Delete file

### Sharing
- `GET /api/share/:shareId` - Access shared file via public link
- `GET /api/info/:shareId` - Get file info for shared file

## File Categories

Files are automatically categorized based on MIME type:

- **Images** 🖼️: JPG, PNG, GIF, SVG, WebP, etc.
- **Videos** 🎥: MP4, AVI, MOV, WebM, etc.
- **Audio** 🎵: MP3, WAV, OGG, M4A, etc.
- **PDFs** 📄: PDF documents
- **Documents** 📝: DOC, DOCX, TXT, etc.
- **Other** 📎: All other file types

## Storage

- **Files**: Stored in `/uploads/` directory with UUID-based names
- **Metadata**: JSON database (`files-metadata.json`) with file information
- **Share Links**: Unique UUID-based sharing identifiers

## Development

### Run in Development Mode
```bash
npm run dev
```
Uses nodemon for auto-restart on file changes.

### Project Configuration
- **Port**: 3000 (configurable via environment)
- **Upload Limit**: 100MB per file
- **File Storage**: Local filesystem
- **Database**: Simple JSON file

## Troubleshooting

### Common Issues

**Server won't start:**
- Check if port 3000 is available
- Ensure Node.js is installed
- Run `npm install` to install dependencies

**Upload fails:**
- Check file size (max 100MB)
- Ensure uploads directory is writable
- Check server console for error messages

**Files not displaying:**
- Check browser console for JavaScript errors
- Verify server is running on http://localhost:3000
- Check if files-metadata.json exists and is readable

### Reset Application
To clear all files and start fresh:
1. Stop the server
2. Delete contents of `uploads/` folder
3. Delete `files-metadata.json` file
4. Restart the server

## Security Notes

⚠️ **Important**: This application is designed for personal use without authentication. 

For production use, consider adding:
- User authentication
- File access permissions
- Upload restrictions
- Secure file sharing with expiration
- Database instead of JSON storage

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge
- Mobile browsers

## License

MIT License - Feel free to modify and use as needed!