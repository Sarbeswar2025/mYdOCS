const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');
const archiver = require('archiver');

const app = express();
const PORT = 3000;

// File paths
const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
const METADATA_FILE = path.join(__dirname, '..', 'files-metadata.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/uploads', express.static(UPLOADS_DIR));

// Initialize metadata file if it doesn't exist
if (!fs.existsSync(METADATA_FILE)) {
    fs.writeFileSync(METADATA_FILE, JSON.stringify([]));
}

// Helper functions for metadata management
const readMetadata = () => {
    try {
        const data = fs.readFileSync(METADATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading metadata:', error);
        return [];
    }
};

const writeMetadata = (metadata) => {
    try {
        fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2));
    } catch (error) {
        console.error('Error writing metadata:', error);
    }
};

// Configure multer for file upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Create uploads directory if it doesn't exist
        if (!fs.existsSync(UPLOADS_DIR)) {
            fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }
        cb(null, UPLOADS_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueId = uuidv4();
        // For folder uploads, preserve the original extension
        const extension = path.extname(file.originalname);
        cb(null, `${uniqueId}${extension}`);
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 100 * 1024 * 1024 // 100MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept all files for folder uploads
        cb(null, true);
    }
});

// Helper function to get file type category
const getFileCategory = (mimetype, filename = '') => {
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('audio/')) return 'audio';
    if (mimetype.startsWith('video/')) return 'video';
    if (mimetype === 'application/pdf') return 'pdf';
    
    // Enhanced document detection
    if (mimetype.startsWith('text/') || 
        mimetype.includes('document') || 
        mimetype.includes('spreadsheet') ||
        mimetype.includes('presentation') ||
        mimetype.includes('officedocument') ||
        mimetype === 'application/msword' ||
        mimetype === 'application/vnd.ms-excel' ||
        mimetype === 'application/vnd.ms-powerpoint' ||
        mimetype === 'application/json' ||
        mimetype === 'application/xml' ||
        filename.match(/\.(txt|md|doc|docx|xls|xlsx|ppt|pptx|json|xml|csv|log|ini|conf|cfg|html|css|js|ts|py|java|cpp|c|h|php|rb|go|rs|swift|kt)$/i)) {
        return 'document';
    }
    
    return 'other';
};

// Routes

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Get all files
app.get('/api/files', (req, res) => {
    const metadata = readMetadata();
    res.json(metadata);
});

// Upload file
app.post('/api/upload', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const metadata = readMetadata();
        const { folderPath = '' } = req.body; // Support folder path for nested uploads
        
        const fileData = {
            id: uuidv4(),
            filename: req.file.originalname,
            storedFilename: req.file.filename,
            size: req.file.size,
            mimetype: req.file.mimetype,
            category: getFileCategory(req.file.mimetype, req.file.originalname),
            uploadDate: new Date().toISOString(),
            shareId: uuidv4(),
            path: req.file.path,
            folderPath: folderPath, // Store folder path
            type: 'file'
        };

        metadata.push(fileData);
        writeMetadata(metadata);

        res.json({
            success: true,
            file: fileData
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Upload failed' });
    }
});

// Upload folder
app.post('/api/upload-folder', upload.array('files'), (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        const metadata = readMetadata();
        const uploadedFiles = [];
        const folderStructure = new Set();

        // Process each file and create folder structure
        req.files.forEach(file => {
            const relativePath = file.originalname;
            const pathParts = relativePath.split('/');
            const filename = pathParts.pop();
            const folderPath = pathParts.join('/');

            // Add folder structure to set
            if (folderPath) {
                let currentPath = '';
                pathParts.forEach(part => {
                    currentPath = currentPath ? `${currentPath}/${part}` : part;
                    folderStructure.add(currentPath);
                });
            }

            const fileData = {
                id: uuidv4(),
                filename: filename,
                storedFilename: file.filename,
                size: file.size,
                mimetype: file.mimetype,
                category: getFileCategory(file.mimetype, filename),
                uploadDate: new Date().toISOString(),
                shareId: uuidv4(),
                path: file.path,
                folderPath: folderPath,
                type: 'file'
            };

            uploadedFiles.push(fileData);
        });

        // Create folder entries
        folderStructure.forEach(folderPath => {
            const pathParts = folderPath.split('/');
            const folderName = pathParts[pathParts.length - 1];
            const parentPath = pathParts.slice(0, -1).join('/');
            
            const folderData = {
                id: uuidv4(),
                filename: folderName,
                type: 'folder',
                folderPath: parentPath,
                uploadDate: new Date().toISOString(),
                shareId: uuidv4(),
                size: 0 // Folders don't have size
            };
            
            metadata.push(folderData);
        });

        // Add all files to metadata
        metadata.push(...uploadedFiles);
        writeMetadata(metadata);

        res.json({
            success: true,
            filesCount: uploadedFiles.length,
            foldersCount: folderStructure.size,
            message: `Uploaded ${uploadedFiles.length} files in ${folderStructure.size} folders`
        });
    } catch (error) {
        console.error('Folder upload error:', error);
        res.status(500).json({ error: 'Folder upload failed' });
    }
});

// Create folder
app.post('/api/create-folder', (req, res) => {
    try {
        const { folderName, parentPath = '' } = req.body;
        
        if (!folderName || !folderName.trim()) {
            return res.status(400).json({ error: 'Folder name is required' });
        }

        const metadata = readMetadata();
        const fullPath = parentPath ? `${parentPath}/${folderName}` : folderName;
        
        // Check if folder already exists
        const existingFolder = metadata.find(item => 
            item.type === 'folder' && 
            item.filename === folderName && 
            item.folderPath === parentPath
        );
        
        if (existingFolder) {
            return res.status(400).json({ error: 'Folder already exists' });
        }

        const folderData = {
            id: uuidv4(),
            filename: folderName.trim(),
            type: 'folder',
            folderPath: parentPath,
            uploadDate: new Date().toISOString(),
            shareId: uuidv4(),
            size: 0
        };

        metadata.push(folderData);
        writeMetadata(metadata);

        res.json({
            success: true,
            folder: folderData
        });
    } catch (error) {
        console.error('Create folder error:', error);
        res.status(500).json({ error: 'Failed to create folder' });
    }
});

// Download file
app.get('/api/download/:id', (req, res) => {
    try {
        const metadata = readMetadata();
        const item = metadata.find(f => f.id === req.params.id);
        
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        // Handle folder download as ZIP
        if (item.type === 'folder') {
            const folderFiles = metadata.filter(f => 
                f.type === 'file' && f.folderPath && f.folderPath.startsWith(item.folderPath + '/')
            );

            if (folderFiles.length === 0) {
                return res.status(400).json({ error: 'Folder is empty' });
            }

            // Create ZIP archive
            const archive = archiver('zip', {
                zlib: { level: 9 } // Maximum compression
            });

            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', `attachment; filename="${item.filename}.zip"`);

            archive.pipe(res);

            // Add all files in the folder to the archive
            folderFiles.forEach(file => {
                const filePath = path.join(UPLOADS_DIR, file.storedFilename);
                if (fs.existsSync(filePath)) {
                    // Get relative path within the folder
                    const relativePath = file.folderPath.replace(item.folderPath + '/', '') + '/' + file.filename;
                    archive.file(filePath, { name: relativePath });
                }
            });

            archive.finalize();
            return;
        }

        // Handle regular file download
        const filePath = path.join(UPLOADS_DIR, item.storedFilename);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found on disk' });
        }

        res.download(filePath, item.filename);
    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ error: 'Download failed' });
    }
});

// Share file (public access)
app.get('/api/share/:shareId', (req, res) => {
    try {
        const metadata = readMetadata();
        const file = metadata.find(f => f.shareId === req.params.shareId);
        
        if (!file) {
            return res.status(404).json({ error: 'Shared file not found' });
        }

        const filePath = path.join(__dirname, '..', 'uploads', file.storedFilename);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found on disk' });
        }

        res.download(filePath, file.filename);
    } catch (error) {
        console.error('Share error:', error);
        res.status(500).json({ error: 'Share failed' });
    }
});

// Get file for preview/streaming
app.get('/api/file/:id', (req, res) => {
    try {
        const metadata = readMetadata();
        const file = metadata.find(f => f.id === req.params.id);
        
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        const filePath = path.join(__dirname, '..', 'uploads', file.storedFilename);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found on disk' });
        }

        // Set appropriate headers for different file types
        res.setHeader('Content-Type', file.mimetype);
        res.setHeader('Content-Disposition', 'inline');
        
        // Stream the file
        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);
    } catch (error) {
        console.error('File serve error:', error);
        res.status(500).json({ error: 'File serve failed' });
    }
});

// Delete file or folder
app.delete('/api/delete/:id', (req, res) => {
    try {
        const metadata = readMetadata();
        const item = metadata.find(f => f.id === req.params.id);
        
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        if (item.type === 'folder') {
            // Delete folder and all its contents
            const folderPath = item.folderPath ? `${item.folderPath}/${item.filename}` : item.filename;
            
            // Find all items in this folder and its subfolders
            const itemsToDelete = metadata.filter(f => 
                f.folderPath && f.folderPath.startsWith(folderPath)
            );
            
            // Add the folder itself
            itemsToDelete.push(item);
            
            // Delete physical files from disk
            itemsToDelete.forEach(itemToDelete => {
                if (itemToDelete.type === 'file' && itemToDelete.storedFilename) {
                    const filePath = path.join(__dirname, '..', 'uploads', itemToDelete.storedFilename);
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                    }
                }
            });
            
            // Remove all items from metadata
            const updatedMetadata = metadata.filter(f => 
                !itemsToDelete.some(itemToDelete => itemToDelete.id === f.id)
            );
            
            writeMetadata(updatedMetadata);
            
            res.json({ 
                success: true, 
                message: `Folder and ${itemsToDelete.length - 1} items deleted successfully` 
            });
        } else {
            // Delete single file
            if (item.storedFilename) {
                const filePath = path.join(__dirname, '..', 'uploads', item.storedFilename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }

            // Remove from metadata
            const updatedMetadata = metadata.filter(f => f.id !== req.params.id);
            writeMetadata(updatedMetadata);

            res.json({ success: true, message: 'File deleted successfully' });
        }
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ error: 'Delete failed' });
    }
});

// Get file info (for sharing links)
app.get('/api/info/:shareId', (req, res) => {
    try {
        const metadata = readMetadata();
        const file = metadata.find(f => f.shareId === req.params.shareId);
        
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Return file info without sensitive data
        res.json({
            filename: file.filename,
            size: file.size,
            mimetype: file.mimetype,
            category: file.category,
            uploadDate: file.uploadDate
        });
    } catch (error) {
        console.error('Info error:', error);
        res.status(500).json({ error: 'Info retrieval failed' });
    }
});

// Rename file
app.put('/api/rename/:id', (req, res) => {
    try {
        const metadata = readMetadata();
        const fileIndex = metadata.findIndex(f => f.id === req.params.id);
        
        if (fileIndex === -1) {
            return res.status(404).json({ error: 'File not found' });
        }

        const { filename } = req.body;
        if (!filename || !filename.trim()) {
            return res.status(400).json({ error: 'Filename is required' });
        }

        metadata[fileIndex].filename = filename.trim();
        writeMetadata(metadata);

        res.json({ success: true, message: 'File renamed successfully' });
    } catch (error) {
        console.error('Rename error:', error);
        res.status(500).json({ error: 'Rename failed' });
    }
});

// Bulk download (as ZIP)
app.post('/api/bulk-download', (req, res) => {
    try {
        const { fileIds } = req.body;
        const metadata = readMetadata();
        const files = metadata.filter(f => fileIds.includes(f.id));
        
        if (files.length === 0) {
            return res.status(404).json({ error: 'No files found' });
        }

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="MyDocs_Files_${new Date().toISOString().split('T')[0]}.zip"`);

        const archive = archiver('zip', { zlib: { level: 9 } });
        
        archive.on('error', (err) => {
            console.error('Archive error:', err);
            res.status(500).json({ error: 'Archive creation failed' });
        });

        archive.pipe(res);

        files.forEach(file => {
            const filePath = path.join(__dirname, '..', 'uploads', file.storedFilename);
            if (fs.existsSync(filePath)) {
                archive.file(filePath, { name: file.filename });
            }
        });

        archive.finalize();
    } catch (error) {
        console.error('Bulk download error:', error);
        res.status(500).json({ error: 'Bulk download failed' });
    }
});

// Bulk delete
app.post('/api/bulk-delete', (req, res) => {
    try {
        const { fileIds } = req.body;
        const metadata = readMetadata();
        
        const filesToDelete = metadata.filter(f => fileIds.includes(f.id));
        
        // Delete files from disk
        filesToDelete.forEach(file => {
            const filePath = path.join(__dirname, '..', 'uploads', file.storedFilename);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });

        // Remove from metadata
        const updatedMetadata = metadata.filter(f => !fileIds.includes(f.id));
        writeMetadata(updatedMetadata);

        res.json({ success: true, message: `${filesToDelete.length} files deleted successfully` });
    } catch (error) {
        console.error('Bulk delete error:', error);
        res.status(500).json({ error: 'Bulk delete failed' });
    }
});

// Storage statistics
app.get('/api/storage-stats', (req, res) => {
    try {
        const metadata = readMetadata();
        
        const stats = {
            totalFiles: metadata.length,
            totalSize: metadata.reduce((sum, file) => sum + file.size, 0),
            averageSize: metadata.length > 0 ? metadata.reduce((sum, file) => sum + file.size, 0) / metadata.length : 0,
            byCategory: {}
        };

        // Group by category
        metadata.forEach(file => {
            if (!stats.byCategory[file.category]) {
                stats.byCategory[file.category] = { count: 0, size: 0 };
            }
            stats.byCategory[file.category].count++;
            stats.byCategory[file.category].size += file.size;
        });

        res.json(stats);
    } catch (error) {
        console.error('Storage stats error:', error);
        res.status(500).json({ error: 'Failed to get storage stats' });
    }
});

// Create advanced share link
app.post('/api/create-share', (req, res) => {
    try {
        const { fileId, password, expiration } = req.body;
        const metadata = readMetadata();
        const file = metadata.find(f => f.id === fileId);
        
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Create new share with advanced options
        const shareId = uuidv4();
        
        // Store advanced share info (in a real app, use a proper database)
        if (!file.advancedShares) {
            file.advancedShares = [];
        }
        
        file.advancedShares.push({
            shareId,
            password,
            expiration: expiration ? new Date(expiration).toISOString() : null,
            createdAt: new Date().toISOString(),
            downloads: 0
        });
        
        writeMetadata(metadata);

        res.json({ success: true, shareId });
    } catch (error) {
        console.error('Create share error:', error);
        res.status(500).json({ error: 'Failed to create share link' });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large' });
        }
    }
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server - bind to all network interfaces for mobile access
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 MyDocs server running at:`);
    console.log(`   Local: http://localhost:${PORT}`);
    console.log(`   Network: http://YOUR_IP_ADDRESS:${PORT}`);
    console.log(`📁 Upload directory: ${path.resolve('uploads')}`);
    console.log(`📄 Metadata file: ${path.resolve(METADATA_FILE)}`);
    console.log(`\n📱 To access from mobile:`);
    console.log(`   1. Find your computer's IP address`);
    console.log(`   2. Open http://YOUR_IP_ADDRESS:${PORT} in mobile browser`);
});

module.exports = app;