// MyDocs Frontend JavaScript

class MyDocsApp {
    constructor() {
        this.files = [];
        this.filteredFiles = [];
        this.selectedFiles = new Set();
        this.currentView = 'grid';
        this.currentPreviewFile = null;
        this.currentFilter = 'all';
        this.currentSort = 'date-desc';
        this.searchQuery = '';
        this.isDarkMode = localStorage.getItem('darkMode') === 'true';
        this.favorites = new Set(JSON.parse(localStorage.getItem('favorites') || '[]'));
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadFiles();
        this.initDarkMode();
        this.bindKeyboardShortcuts();
    }

    bindEvents() {
        // File upload events
        const dropZone = document.getElementById('drop-zone');
        const fileInput = document.getElementById('file-input');
        const browseBtn = document.getElementById('browse-btn');

        // Drag and drop
        dropZone.addEventListener('dragover', this.handleDragOver.bind(this));
        dropZone.addEventListener('dragleave', this.handleDragLeave.bind(this));
        dropZone.addEventListener('drop', this.handleDrop.bind(this));
        dropZone.addEventListener('click', () => fileInput.click());

        // File selection
        browseBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', this.handleFileSelect.bind(this));

        // Folder upload events
        const folderInput = document.getElementById('folder-input');
        const uploadFolderBtn = document.getElementById('browse-folder-btn');
        uploadFolderBtn.addEventListener('click', () => folderInput.click());
        folderInput.addEventListener('change', this.handleFolderSelect.bind(this));

        // Create folder events
        const createFolderBtn = document.getElementById('create-folder-btn');
        createFolderBtn.addEventListener('click', this.showCreateFolderModal.bind(this));

        // View toggle
        document.getElementById('grid-view').addEventListener('click', () => this.setView('grid'));
        document.getElementById('list-view').addEventListener('click', () => this.setView('list'));

        // Refresh button
        document.getElementById('refresh-btn').addEventListener('click', this.loadFiles.bind(this));

        // Modal events
        document.getElementById('close-preview').addEventListener('click', this.closePreview.bind(this));
        document.getElementById('close-share').addEventListener('click', this.closeShareModal.bind(this));
        document.getElementById('copy-link').addEventListener('click', this.copyShareLink.bind(this));

        // Preview modal actions
        document.getElementById('download-preview').addEventListener('click', this.downloadCurrentFile.bind(this));
        document.getElementById('share-preview').addEventListener('click', this.shareCurrentFile.bind(this));

        // Close modals on background click
        document.getElementById('preview-modal').addEventListener('click', (e) => {
            if (e.target.id === 'preview-modal') this.closePreview();
        });
        document.getElementById('share-modal').addEventListener('click', (e) => {
            if (e.target.id === 'share-modal') this.closeShareModal();
        });

        // Search and filter events
        document.getElementById('search-input').addEventListener('input', this.handleSearch.bind(this));
        document.getElementById('sort-select').addEventListener('change', this.handleSort.bind(this));
        
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => this.setFilter(btn.dataset.filter));
        });
        
        // Bulk operations
        document.getElementById('select-all').addEventListener('click', this.toggleSelectAll.bind(this));
        document.getElementById('bulk-download').addEventListener('click', this.bulkDownload.bind(this));
        document.getElementById('bulk-delete').addEventListener('click', this.bulkDelete.bind(this));
        document.getElementById('clear-selection').addEventListener('click', this.clearSelection.bind(this));
        
        // Dark mode toggle
        document.getElementById('dark-mode-toggle').addEventListener('click', this.toggleDarkMode.bind(this));
        
        // Storage dashboard
        document.getElementById('storage-dashboard').addEventListener('click', this.showStorageDashboard.bind(this));
        document.getElementById('close-storage').addEventListener('click', this.closeStorageModal.bind(this));
        
        // Rename modal
        document.getElementById('cancel-rename').addEventListener('click', this.closeRenameModal.bind(this));
        document.getElementById('confirm-rename').addEventListener('click', this.confirmRename.bind(this));
        
        // Create folder modal
        document.getElementById('cancel-create-folder').addEventListener('click', this.closeCreateFolderModal.bind(this));
        document.getElementById('confirm-create-folder').addEventListener('click', this.confirmCreateFolder.bind(this));
        
        // Advanced sharing
        document.getElementById('password-protect').addEventListener('change', this.togglePasswordField.bind(this));
        document.getElementById('set-expiration').addEventListener('change', this.toggleExpirationField.bind(this));
        document.getElementById('create-share').addEventListener('click', this.createAdvancedShare.bind(this));

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closePreview();
                this.closeShareModal();
                this.closeRenameModal();
                this.closeStorageModal();
                this.closeCreateFolderModal();
            }
        });
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('drop-zone').classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('drop-zone').classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('drop-zone').classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files);
        this.uploadFiles(files);
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.uploadFiles(files);
        e.target.value = ''; // Reset input
    }

    async uploadFiles(files) {
        if (files.length === 0) return;

        const progressContainer = document.getElementById('upload-progress');
        const progressBar = document.getElementById('progress-bar');
        const uploadStatus = document.getElementById('upload-status');
        const uploadPercentage = document.getElementById('upload-percentage');

        progressContainer.classList.remove('hidden');

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            try {
                uploadStatus.textContent = `Uploading ${file.name} (${i + 1}/${files.length})`;
                
                const formData = new FormData();
                formData.append('file', file);

                const response = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData
                });

                if (!response.ok) {
                    throw new Error(`Upload failed: ${response.statusText}`);
                }

                const result = await response.json();
                
                if (result.success) {
                    const progress = ((i + 1) / files.length) * 100;
                    progressBar.style.width = `${progress}%`;
                    uploadPercentage.textContent = `${Math.round(progress)}%`;
                    
                    this.showToast('success', `${file.name} uploaded successfully`);
                } else {
                    throw new Error(result.error || 'Upload failed');
                }
                
            } catch (error) {
                console.error('Upload error:', error);
                this.showToast('error', `Failed to upload ${file.name}: ${error.message}`);
            }
        }

        progressContainer.classList.add('hidden');
        progressBar.style.width = '0%';
        uploadPercentage.textContent = '0%';
        
        // Reload files
        await this.loadFiles();
    }

    handleFolderSelect(e) {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        
        this.uploadFolder(files);
        e.target.value = ''; // Reset input
    }

    async uploadFolder(files) {
        if (files.length === 0) return;

        const progressContainer = document.getElementById('upload-progress');
        const progressBar = document.getElementById('progress-bar');
        const uploadStatus = document.getElementById('upload-status');
        const uploadPercentage = document.getElementById('upload-percentage');

        progressContainer.classList.remove('hidden');
        uploadStatus.textContent = `Uploading folder with ${files.length} files...`;

        try {
            const formData = new FormData();
            
            // Add all files with their relative paths
            files.forEach(file => {
                formData.append('files', file);
            });

            const response = await fetch('/api/upload-folder', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`Upload failed: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                progressBar.style.width = '100%';
                uploadPercentage.textContent = '100%';
                this.showToast('success', `Folder uploaded successfully (${files.length} files)`);
            } else {
                throw new Error(result.error || 'Folder upload failed');
            }
            
        } catch (error) {
            console.error('Folder upload error:', error);
            this.showToast('error', `Failed to upload folder: ${error.message}`);
        } finally {
            progressContainer.classList.add('hidden');
            progressBar.style.width = '0%';
            uploadPercentage.textContent = '0%';
            
            // Reload files
            await this.loadFiles();
        }
    }

    showCreateFolderModal() {
        document.getElementById('create-folder-modal').classList.remove('hidden');
        document.getElementById('folder-name-input').value = '';
        document.getElementById('folder-name-input').focus();
    }

    closeCreateFolderModal() {
        document.getElementById('create-folder-modal').classList.add('hidden');
    }

    async confirmCreateFolder() {
        const folderName = document.getElementById('folder-name-input').value.trim();
        
        if (!folderName) {
            this.showToast('error', 'Please enter a folder name');
            return;
        }

        try {
            const response = await fetch('/api/create-folder', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ folderName })
            });

            if (!response.ok) {
                throw new Error(`Create folder failed: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                this.showToast('success', `Folder "${folderName}" created successfully`);
                this.closeCreateFolderModal();
                await this.loadFiles();
            } else {
                throw new Error(result.error || 'Failed to create folder');
            }
            
        } catch (error) {
            console.error('Create folder error:', error);
            this.showToast('error', `Failed to create folder: ${error.message}`);
        }
    }

    async loadFiles() {
        try {
            this.showLoading(true);
            
            const response = await fetch('/api/files');
            if (!response.ok) {
                throw new Error('Failed to load files');
            }
            
            this.files = await response.json();
            this.applyFilters();
            
        } catch (error) {
            console.error('Load files error:', error);
            this.showToast('error', 'Failed to load files');
        } finally {
            this.showLoading(false);
        }
    }

    applyFilters() {
        let filtered = [...this.files];
        
        // Apply search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(file => 
                file.filename.toLowerCase().includes(query)
            );
        }
        
        // Apply category filter
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(file => file.category === this.currentFilter);
        }
        
        // Apply sorting
        filtered.sort((a, b) => {
            switch (this.currentSort) {
                case 'date-desc':
                    return new Date(b.uploadDate) - new Date(a.uploadDate);
                case 'date-asc':
                    return new Date(a.uploadDate) - new Date(b.uploadDate);
                case 'name-asc':
                    return a.filename.localeCompare(b.filename);
                case 'name-desc':
                    return b.filename.localeCompare(a.filename);
                case 'size-desc':
                    return b.size - a.size;
                case 'size-asc':
                    return a.size - b.size;
                default:
                    return 0;
            }
        });
        
        this.filteredFiles = filtered;
        this.renderFiles();
        this.updateFileCount();
    }

    handleSearch(e) {
        this.searchQuery = e.target.value;
        this.applyFilters();
    }

    handleSort(e) {
        this.currentSort = e.target.value;
        this.applyFilters();
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update filter button styles
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.applyFilters();
    }

    renderFiles() {
        const container = document.getElementById('files-grid');
        const emptyState = document.getElementById('empty-state');

        if (this.filteredFiles.length === 0) {
            container.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        
        const isListView = this.currentView === 'list';
        container.className = isListView 
            ? 'space-y-2' 
            : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4';

        container.innerHTML = this.filteredFiles.map(file => this.createFileCard(file, isListView)).join('');

        // Add event listeners to file cards
        container.querySelectorAll('.file-card').forEach((card, index) => {
            const file = this.filteredFiles[index];
            
            // File selection
            const checkbox = card.querySelector('.file-checkbox');
            if (checkbox) {
                checkbox.addEventListener('change', (e) => {
                    e.stopPropagation();
                    this.toggleFileSelection(file.id, e.target.checked);
                });
            }
            
            // File preview (only if not clicking checkbox)
            card.addEventListener('click', (e) => {
                if (!e.target.matches('.file-checkbox') && !e.target.closest('button')) {
                    this.previewFile(file);
                }
            });
            
            // Context menu for additional actions
            card.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showContextMenu(e, file);
            });
        });
    }

    createFileCard(file, isListView) {
        const isFolder = file.type === 'folder';
        const formattedSize = isFolder ? '-' : this.formatFileSize(file.size);
        const formattedDate = this.formatDate(file.uploadDate || file.createdDate);
        const icon = isFolder ? 'fas fa-folder' : this.getFileIcon(file.category);
        const isSelected = this.selectedFiles.has(file.id);
        const isFavorite = this.favorites.has(file.id);
        const selectedClass = isSelected ? 'selected' : '';

        if (isListView) {
            return `
                <div class="file-card list-view bg-white border rounded-lg p-3 hover:shadow-md transition-all cursor-pointer ${selectedClass}" data-file-id="${file.id}">
                    <div class="flex items-center space-x-4">
                        <input type="checkbox" class="file-checkbox" ${isSelected ? 'checked' : ''}>
                        <div class="file-icon ${isFolder ? 'folder' : file.category} text-2xl ${isFolder ? 'text-blue-500' : ''}">
                            <i class="${icon}"></i>
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center">
                                <h3 class="font-medium text-gray-900 truncate flex-1" title="${file.filename}">${file.filename}</h3>
                                ${isFavorite ? '<i class="fas fa-heart text-red-500 ml-2" title="Favorite"></i>' : ''}
                            </div>
                            <p class="text-sm text-gray-500">${formattedSize} • ${formattedDate}</p>
                        </div>
                        <div class="flex items-center space-x-2">
                            <button class="text-gray-400 hover:text-yellow-600" onclick="event.stopPropagation(); app.toggleFavorite('${file.id}')" title="Toggle Favorite">
                                <i class="fas fa-star"></i>
                            </button>
                            <button class="text-gray-400 hover:text-blue-600" onclick="event.stopPropagation(); app.renameFile('${file.id}')" title="Rename">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="text-gray-400 hover:text-blue-600" onclick="event.stopPropagation(); app.downloadFile('${file.id}')" title="Download">
                                <i class="fas fa-download"></i>
                            </button>
                            <button class="text-gray-400 hover:text-green-600" onclick="event.stopPropagation(); app.shareFile('${file.id}')" title="Share">
                                <i class="fas fa-share"></i>
                            </button>
                            <button class="text-gray-400 hover:text-red-600" onclick="event.stopPropagation(); app.deleteFile('${file.id}')" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="file-card bg-white border rounded-lg overflow-hidden hover:shadow-md transition-all cursor-pointer relative ${selectedClass}" data-file-id="${file.id}">
                <input type="checkbox" class="file-checkbox absolute top-2 left-2 z-10" ${isSelected ? 'checked' : ''}>
                ${isFavorite ? '<i class="fas fa-heart text-red-500 absolute top-2 right-2 z-10"></i>' : ''}
                
                <!-- Thumbnail/Preview Area -->
                <div class="thumbnail-area aspect-square bg-gray-50 relative overflow-hidden">
                    ${isFolder ? this.generateFolderThumbnail() : this.generateThumbnail(file)}
                    <div class="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                    <div class="file-size-badge absolute bottom-2 left-2 text-white text-xs bg-black/50 px-2 py-1 rounded">
                        ${formattedSize}
                    </div>
                </div>
                
                <!-- File Info Area -->
                <div class="p-3">
                    <h3 class="font-medium text-gray-900 text-sm mb-1 truncate" title="${file.filename}">
                        ${file.filename}
                    </h3>
                    <div class="file-date text-xs text-gray-500 mb-3">
                        ${formattedDate}
                    </div>
                    <div class="flex justify-center space-x-1">
                        <button class="text-gray-400 hover:text-yellow-600 p-1 text-xs" onclick="event.stopPropagation(); app.toggleFavorite('${file.id}')" title="Toggle Favorite">
                            <i class="fas fa-star"></i>
                        </button>
                        <button class="text-gray-400 hover:text-blue-600 p-1 text-xs" onclick="event.stopPropagation(); app.renameFile('${file.id}')" title="Rename">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="text-gray-400 hover:text-blue-600 p-1 text-xs" onclick="event.stopPropagation(); app.downloadFile('${file.id}')" title="Download">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="text-gray-400 hover:text-green-600 p-1 text-xs" onclick="event.stopPropagation(); app.shareFile('${file.id}')" title="Share">
                            <i class="fas fa-share"></i>
                        </button>
                        <button class="text-gray-400 hover:text-red-600 p-1 text-xs" onclick="event.stopPropagation(); app.deleteFile('${file.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    getFileIcon(category) {
        const icons = {
            image: 'fas fa-image',
            video: 'fas fa-video',
            audio: 'fas fa-music',
            pdf: 'fas fa-file-pdf',
            document: 'fas fa-file-alt',
            other: 'fas fa-file'
        };
        return icons[category] || icons.other;
    }

    formatFileSize(bytes) {
        const sizes = ['B', 'KB', 'MB', 'GB'];
        if (bytes === 0) return '0 B';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
        });
    }

    setView(view) {
        this.currentView = view;
        
        // Update buttons
        document.getElementById('grid-view').className = view === 'grid' 
            ? 'px-3 py-1 rounded text-sm bg-white shadow-sm' 
            : 'px-3 py-1 rounded text-sm text-gray-600';
        document.getElementById('list-view').className = view === 'list' 
            ? 'px-3 py-1 rounded text-sm bg-white shadow-sm' 
            : 'px-3 py-1 rounded text-sm text-gray-600';
        
        this.renderFiles();
    }

    updateFileCount() {
        const totalFiles = this.files.length;
        const filteredFiles = this.filteredFiles.length;
        const countText = filteredFiles === totalFiles 
            ? `(${totalFiles})` 
            : `(${filteredFiles}/${totalFiles})`;
        document.getElementById('file-count').textContent = countText;
    }

    // Selection Management
    toggleFileSelection(fileId, isSelected) {
        if (isSelected) {
            this.selectedFiles.add(fileId);
        } else {
            this.selectedFiles.delete(fileId);
        }
        
        this.updateSelectionUI();
    }

    toggleSelectAll() {
        if (this.selectedFiles.size === this.filteredFiles.length && this.filteredFiles.length > 0) {
            // Deselect all
            this.selectedFiles.clear();
        } else {
            // Select all filtered files
            this.filteredFiles.forEach(file => this.selectedFiles.add(file.id));
        }
        
        this.updateSelectionUI();
        this.renderFiles();
    }

    clearSelection() {
        this.selectedFiles.clear();
        this.updateSelectionUI();
        this.renderFiles();
    }

    updateSelectionUI() {
        const bulkActions = document.getElementById('bulk-actions');
        const selectedCount = document.getElementById('selected-count');
        const selectAllBtn = document.getElementById('select-all');
        
        if (this.selectedFiles.size > 0) {
            bulkActions.classList.remove('hidden');
            selectedCount.textContent = `${this.selectedFiles.size} selected`;
        } else {
            bulkActions.classList.add('hidden');
        }
        
        // Update select all button icon
        const selectAllIcon = selectAllBtn.querySelector('i');
        if (this.selectedFiles.size === this.filteredFiles.length && this.filteredFiles.length > 0) {
            selectAllIcon.className = 'fas fa-check-square';
        } else if (this.selectedFiles.size > 0) {
            selectAllIcon.className = 'fas fa-minus-square';
        } else {
            selectAllIcon.className = 'fas fa-square';
        }
    }

    // Bulk Operations
    async bulkDownload() {
        if (this.selectedFiles.size === 0) return;
        
        try {
            const selectedFileIds = Array.from(this.selectedFiles);
            const response = await fetch('/api/bulk-download', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileIds: selectedFileIds })
            });
            
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `MyDocs_Files_${new Date().toISOString().split('T')[0]}.zip`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                this.showToast('success', `Downloaded ${this.selectedFiles.size} files as ZIP`);
            } else {
                throw new Error('Bulk download failed');
            }
        } catch (error) {
            console.error('Bulk download error:', error);
            this.showToast('error', 'Failed to download files');
        }
    }

    async bulkDelete() {
        if (this.selectedFiles.size === 0) return;
        
        const fileCount = this.selectedFiles.size;
        if (!confirm(`Are you sure you want to delete ${fileCount} file(s)?`)) return;
        
        try {
            const selectedFileIds = Array.from(this.selectedFiles);
            const response = await fetch('/api/bulk-delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileIds: selectedFileIds })
            });
            
            if (response.ok) {
                this.showToast('success', `Deleted ${fileCount} files`);
                this.clearSelection();
                await this.loadFiles();
            } else {
                throw new Error('Bulk delete failed');
            }
        } catch (error) {
            console.error('Bulk delete error:', error);
            this.showToast('error', 'Failed to delete files');
        }
    }

    // Dark Mode
    initDarkMode() {
        if (this.isDarkMode) {
            document.body.classList.add('dark');
            document.documentElement.classList.add('dark');
            const toggleBtn = document.getElementById('dark-mode-toggle');
            if (toggleBtn) {
                toggleBtn.querySelector('i').className = 'fas fa-sun';
            }
        }
        console.log('Dark mode initialized:', this.isDarkMode); // Debug log
    }

    toggleDarkMode() {
        this.isDarkMode = !this.isDarkMode;
        
        // Apply dark mode to body
        if (this.isDarkMode) {
            document.body.classList.add('dark');
            document.documentElement.classList.add('dark');
        } else {
            document.body.classList.remove('dark');
            document.documentElement.classList.remove('dark');
        }
        
        // Update icon
        const icon = document.getElementById('dark-mode-toggle').querySelector('i');
        icon.className = this.isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
        
        // Save to localStorage
        localStorage.setItem('darkMode', this.isDarkMode.toString());
        
        // Show notification
        this.showToast('info', `Dark mode ${this.isDarkMode ? 'enabled' : 'disabled'}`);
        
        console.log('Dark mode toggled:', this.isDarkMode); // Debug log
    }

    // Favorites
    toggleFavorite(fileId) {
        if (this.favorites.has(fileId)) {
            this.favorites.delete(fileId);
            this.showToast('info', 'Removed from favorites');
        } else {
            this.favorites.add(fileId);
            this.showToast('info', 'Added to favorites');
        }
        
        localStorage.setItem('favorites', JSON.stringify(Array.from(this.favorites)));
        this.renderFiles();
    }

    // Keyboard Shortcuts
    bindKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key.toLowerCase()) {
                    case 'u':
                        e.preventDefault();
                        document.getElementById('file-input').click();
                        break;
                    case 'a':
                        if (this.filteredFiles.length > 0) {
                            e.preventDefault();
                            this.toggleSelectAll();
                        }
                        break;
                    case 'f':
                        e.preventDefault();
                        document.getElementById('search-input').focus();
                        break;
                }
            }
            
            if (e.key === 'Delete' && this.selectedFiles.size > 0) {
                this.bulkDelete();
            }
        });
    }

    previewFile(file) {
        // Handle folders differently - navigate into them instead of previewing
        if (file.type === 'folder') {
            this.navigateToFolder(file);
            return;
        }

        this.currentPreviewFile = file;
        
        const modal = document.getElementById('preview-modal');
        const title = document.getElementById('preview-title');
        const info = document.getElementById('preview-info');
        const icon = document.getElementById('preview-icon');
        const content = document.getElementById('preview-content');

        title.textContent = file.filename;
        info.textContent = `${this.formatFileSize(file.size)} • ${this.formatDate(file.uploadDate)}`;
        icon.className = `fas ${this.getFileIcon(file.category).split(' ')[1]} text-blue-600`;

        // Clear previous content
        content.innerHTML = '';

        // Generate preview based on file type
        this.generatePreview(file, content);

        modal.classList.remove('hidden');
        modal.querySelector('.bg-white').classList.add('modal-enter');
    }

    navigateToFolder(folder) {
        this.showToast('info', `Navigating to folder: ${folder.filename}`);
        // TODO: Implement folder navigation functionality
        // For now, just show a message
        console.log('Navigate to folder:', folder);
    }

    generatePreview(file, container) {
        const fileUrl = `/api/file/${file.id}`;

        switch (file.category) {
            case 'image':
                container.innerHTML = `
                    <div class="text-center">
                        <img src="${fileUrl}" alt="${file.filename}" class="max-w-full h-auto rounded shadow-lg" 
                             onload="this.style.opacity=1" style="opacity:0; transition: opacity 0.3s;">
                        <div class="mt-4 text-sm text-gray-600">
                            <p><strong>File:</strong> ${file.filename}</p>
                            <p><strong>Size:</strong> ${this.formatFileSize(file.size)}</p>
                            <p><strong>Type:</strong> ${file.mimetype}</p>
                        </div>
                    </div>
                `;
                break;

            case 'video':
                container.innerHTML = `
                    <div class="text-center">
                        <video controls class="w-full rounded shadow-lg" style="max-height: 500px;">
                            <source src="${fileUrl}" type="${file.mimetype}">
                            Your browser does not support the video tag.
                        </video>
                        <div class="mt-4 text-sm text-gray-600">
                            <p><strong>File:</strong> ${file.filename}</p>
                            <p><strong>Size:</strong> ${this.formatFileSize(file.size)}</p>
                            <p><strong>Type:</strong> ${file.mimetype}</p>
                        </div>
                    </div>
                `;
                break;

            case 'audio':
                container.innerHTML = `
                    <div class="text-center">
                        <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-8 mb-4">
                            <i class="fas fa-music text-6xl text-blue-500 mb-4"></i>
                            <h3 class="font-medium text-gray-900 dark:text-gray-100 text-lg">${file.filename}</h3>
                            <p class="text-gray-600 dark:text-gray-400 mt-2">Audio File</p>
                        </div>
                        <audio controls class="w-full mb-4">
                            <source src="${fileUrl}" type="${file.mimetype}">
                            Your browser does not support the audio tag.
                        </audio>
                        <div class="text-sm text-gray-600 dark:text-gray-400">
                            <p><strong>File:</strong> ${file.filename}</p>
                            <p><strong>Size:</strong> ${this.formatFileSize(file.size)}</p>
                            <p><strong>Type:</strong> ${file.mimetype}</p>
                        </div>
                    </div>
                `;
                break;

            case 'pdf':
                container.innerHTML = `
                    <div class="text-center">
                        <iframe src="${fileUrl}#view=FitH" class="w-full rounded shadow-lg border" 
                                style="min-height: 600px; height: 70vh;">
                            <div class="p-8 text-center">
                                <i class="fas fa-file-pdf text-6xl text-red-500 mb-4"></i>
                                <p class="text-gray-600 mb-4">Your browser does not support PDF preview.</p>
                                <a href="${fileUrl}" target="_blank" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                                    <i class="fas fa-external-link-alt mr-2"></i>Open PDF in new tab
                                </a>
                            </div>
                        </iframe>
                        <div class="mt-4 text-sm text-gray-600 dark:text-gray-400">
                            <p><strong>File:</strong> ${file.filename}</p>
                            <p><strong>Size:</strong> ${this.formatFileSize(file.size)}</p>
                            <p><strong>Pages:</strong> PDF Document</p>
                        </div>
                    </div>
                `;
                break;

            case 'document':
                this.generateDocumentPreview(file, container, fileUrl);
                break;

            default:
                this.generateGenericPreview(file, container, fileUrl);
        }
    }

    generateDocumentPreview(file, container, fileUrl) {
        const isTextFile = file.mimetype.startsWith('text/') || 
                          file.filename.match(/\.(txt|md|json|xml|csv|log|ini|conf|cfg)$/i);
        
        if (isTextFile) {
            // Try to load and display text content
            fetch(fileUrl)
                .then(response => response.text())
                .then(text => {
                    const truncatedText = text.length > 5000 ? text.substring(0, 5000) + '\n\n... (truncated)' : text;
                    container.innerHTML = `
                        <div class="text-left">
                            <div class="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 mb-4">
                                <div class="flex items-center mb-2">
                                    <i class="fas fa-file-alt text-blue-500 text-xl mr-2"></i>
                                    <span class="font-medium">${file.filename}</span>
                                </div>
                                <div class="text-sm text-gray-600 dark:text-gray-400">
                                    <span>Size: ${this.formatFileSize(file.size)}</span>
                                    <span class="mx-2">•</span>
                                    <span>Type: ${file.mimetype}</span>
                                </div>
                            </div>
                            <div class="border rounded-lg p-4 bg-white dark:bg-gray-800 max-h-96 overflow-y-auto">
                                <pre class="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 font-mono">${this.escapeHtml(truncatedText)}</pre>
                            </div>
                            <div class="mt-4 text-center">
                                <a href="${fileUrl}" target="_blank" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                                    <i class="fas fa-external-link-alt mr-2"></i>Open full file
                                </a>
                            </div>
                        </div>
                    `;
                })
                .catch(error => {
                    this.generateGenericPreview(file, container, fileUrl);
                });
        } else {
            // Office documents and other non-text documents
            container.innerHTML = `
                <div class="text-center py-8">
                    <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-8 mb-6">
                        <i class="${this.getFileIcon(file.category)} text-6xl text-blue-500 mb-4"></i>
                        <h3 class="font-medium text-gray-900 dark:text-gray-100 text-lg mb-2">${file.filename}</h3>
                        <p class="text-gray-600 dark:text-gray-400">${this.getFileTypeDescription(file.mimetype)}</p>
                        <div class="mt-4 text-sm text-gray-600 dark:text-gray-400">
                            <p><strong>Size:</strong> ${this.formatFileSize(file.size)}</p>
                            <p><strong>Type:</strong> ${file.mimetype}</p>
                            <p><strong>Uploaded:</strong> ${this.formatDate(file.uploadDate)}</p>
                        </div>
                    </div>
                    <div class="space-x-4">
                        <a href="${fileUrl}" target="_blank" class="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                            <i class="fas fa-external-link-alt mr-2"></i>Open File
                        </a>
                        <button onclick="app.downloadFile('${file.id}')" class="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">
                            <i class="fas fa-download mr-2"></i>Download
                        </button>
                    </div>
                </div>
            `;
        }
    }

    generateGenericPreview(file, container, fileUrl) {
        container.innerHTML = `
            <div class="text-center py-8">
                <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-8 mb-6">
                    <i class="${this.getFileIcon(file.category)} text-6xl text-gray-500 mb-4"></i>
                    <h3 class="font-medium text-gray-900 dark:text-gray-100 text-lg mb-2">${file.filename}</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-4">${this.getFileTypeDescription(file.mimetype)}</p>
                    
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 dark:text-gray-400 mb-6">
                        <div class="bg-white dark:bg-gray-800 p-3 rounded">
                            <div class="font-medium text-gray-900 dark:text-gray-100">File Size</div>
                            <div>${this.formatFileSize(file.size)}</div>
                        </div>
                        <div class="bg-white dark:bg-gray-800 p-3 rounded">
                            <div class="font-medium text-gray-900 dark:text-gray-100">File Type</div>
                            <div>${file.mimetype}</div>
                        </div>
                        <div class="bg-white dark:bg-gray-800 p-3 rounded">
                            <div class="font-medium text-gray-900 dark:text-gray-100">Upload Date</div>
                            <div>${this.formatDate(file.uploadDate)}</div>
                        </div>
                    </div>
                </div>
                
                <div class="space-x-4">
                    <a href="${fileUrl}" target="_blank" class="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                        <i class="fas fa-external-link-alt mr-2"></i>Open File
                    </a>
                    <button onclick="app.downloadFile('${file.id}')" class="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">
                        <i class="fas fa-download mr-2"></i>Download
                    </button>
                </div>
            </div>
        `;
    }

    getFileTypeDescription(mimetype) {
        const descriptions = {
            'application/pdf': 'PDF Document',
            'application/msword': 'Microsoft Word Document',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word Document (DOCX)',
            'application/vnd.ms-excel': 'Microsoft Excel Spreadsheet',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel Spreadsheet (XLSX)',
            'application/vnd.ms-powerpoint': 'Microsoft PowerPoint Presentation',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint Presentation (PPTX)',
            'text/plain': 'Plain Text File',
            'text/html': 'HTML Document',
            'text/css': 'CSS Stylesheet',
            'text/javascript': 'JavaScript File',
            'application/json': 'JSON Data File',
            'application/xml': 'XML Document',
            'text/csv': 'CSV Spreadsheet',
            'application/zip': 'ZIP Archive',
            'application/x-rar-compressed': 'RAR Archive',
            'image/jpeg': 'JPEG Image',
            'image/png': 'PNG Image',
            'image/gif': 'GIF Image',
            'image/svg+xml': 'SVG Vector Image',
            'video/mp4': 'MP4 Video',
            'video/avi': 'AVI Video',
            'video/quicktime': 'QuickTime Video',
            'audio/mpeg': 'MP3 Audio',
            'audio/wav': 'WAV Audio',
            'audio/ogg': 'OGG Audio'
        };
        return descriptions[mimetype] || 'Unknown File Type';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    generateThumbnail(file) {
        const fileUrl = `/api/file/${file.id}`;
        
        switch (file.category) {
            case 'image':
                return `
                    <img src="${fileUrl}" alt="${file.filename}" 
                         class="w-full h-full object-cover"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="w-full h-full flex items-center justify-center bg-gray-100" style="display:none;">
                        <i class="fas fa-image text-4xl text-gray-400"></i>
                    </div>
                `;
            
            case 'video':
                return `
                    <video class="w-full h-full object-cover" muted preload="metadata">
                        <source src="${fileUrl}#t=1" type="${file.mimetype}">
                    </video>
                    <div class="video-overlay absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 hover:opacity-100 transition-opacity duration-200 md:opacity-100">
                        <div class="bg-black/60 rounded-full p-2 md:p-3">
                            <i class="fas fa-play text-white text-sm md:text-xl"></i>
                        </div>
                    </div>
                `;
            
            case 'pdf':
                return `
                    <div class="w-full h-full flex flex-col items-center justify-center bg-red-50">
                        <i class="fas fa-file-pdf text-4xl text-red-500 mb-2"></i>
                        <span class="text-xs text-red-600 font-medium">PDF</span>
                        <div class="mt-1 text-xs text-gray-500 text-center px-2">
                            ${this.truncateText(file.filename, 20)}
                        </div>
                    </div>
                `;
            
            case 'audio':
                return `
                    <div class="w-full h-full flex flex-col items-center justify-center bg-purple-50">
                        <i class="fas fa-music text-4xl text-purple-500 mb-2"></i>
                        <span class="text-xs text-purple-600 font-medium">AUDIO</span>
                        <div class="mt-1 text-xs text-gray-500 text-center px-2">
                            ${this.truncateText(file.filename, 20)}
                        </div>
                    </div>
                `;
            
            case 'document':
                const docInfo = this.getDocumentThumbnail(file);
                return `
                    <div class="w-full h-full flex flex-col items-center justify-center ${docInfo.bgColor}">
                        <i class="${docInfo.icon} text-4xl ${docInfo.textColor} mb-2"></i>
                        <span class="text-xs ${docInfo.textColor} font-medium">${docInfo.label}</span>
                        <div class="mt-1 text-xs text-gray-500 text-center px-2">
                            ${this.truncateText(file.filename, 20)}
                        </div>
                    </div>
                `;
            
            default:
                return `
                    <div class="w-full h-full flex flex-col items-center justify-center bg-gray-50">
                        <i class="fas fa-file text-4xl text-gray-400 mb-2"></i>
                        <span class="text-xs text-gray-600 font-medium">FILE</span>
                        <div class="mt-1 text-xs text-gray-500 text-center px-2">
                            ${this.truncateText(file.filename, 20)}
                        </div>
                    </div>
                `;
        }
    }

    generateFolderThumbnail() {
        return `
            <div class="w-full h-full flex flex-col items-center justify-center bg-blue-50">
                <i class="fas fa-folder text-6xl text-blue-500 mb-2"></i>
                <span class="text-xs text-blue-600 font-medium">FOLDER</span>
            </div>
        `;
    }

    getDocumentThumbnail(file) {
        const filename = file.filename.toLowerCase();
        const mimetype = file.mimetype;
        
        if (filename.endsWith('.txt') || mimetype === 'text/plain') {
            return { icon: 'fas fa-file-alt', bgColor: 'bg-blue-50', textColor: 'text-blue-500', label: 'TXT' };
        }
        if (filename.match(/\.(doc|docx)$/) || mimetype.includes('word')) {
            return { icon: 'fas fa-file-word', bgColor: 'bg-blue-50', textColor: 'text-blue-600', label: 'DOC' };
        }
        if (filename.match(/\.(xls|xlsx)$/) || mimetype.includes('spreadsheet')) {
            return { icon: 'fas fa-file-excel', bgColor: 'bg-green-50', textColor: 'text-green-600', label: 'XLS' };
        }
        if (filename.match(/\.(ppt|pptx)$/) || mimetype.includes('presentation')) {
            return { icon: 'fas fa-file-powerpoint', bgColor: 'bg-orange-50', textColor: 'text-orange-600', label: 'PPT' };
        }
        if (filename.endsWith('.json') || mimetype === 'application/json') {
            return { icon: 'fas fa-code', bgColor: 'bg-yellow-50', textColor: 'text-yellow-600', label: 'JSON' };
        }
        if (filename.match(/\.(html|htm)$/) || mimetype === 'text/html') {
            return { icon: 'fab fa-html5', bgColor: 'bg-orange-50', textColor: 'text-orange-500', label: 'HTML' };
        }
        if (filename.endsWith('.css') || mimetype === 'text/css') {
            return { icon: 'fab fa-css3-alt', bgColor: 'bg-blue-50', textColor: 'text-blue-500', label: 'CSS' };
        }
        if (filename.match(/\.(js|ts)$/) || mimetype === 'text/javascript') {
            return { icon: 'fab fa-js-square', bgColor: 'bg-yellow-50', textColor: 'text-yellow-500', label: 'JS' };
        }
        if (filename.match(/\.(py)$/) || mimetype === 'text/x-python') {
            return { icon: 'fab fa-python', bgColor: 'bg-green-50', textColor: 'text-green-500', label: 'PY' };
        }
        if (filename.endsWith('.csv') || mimetype === 'text/csv') {
            return { icon: 'fas fa-table', bgColor: 'bg-green-50', textColor: 'text-green-600', label: 'CSV' };
        }
        if (filename.endsWith('.md')) {
            return { icon: 'fab fa-markdown', bgColor: 'bg-gray-50', textColor: 'text-gray-600', label: 'MD' };
        }
        
        return { icon: 'fas fa-file-alt', bgColor: 'bg-blue-50', textColor: 'text-blue-500', label: 'DOC' };
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    closePreview() {
        document.getElementById('preview-modal').classList.add('hidden');
        this.currentPreviewFile = null;
    }

    downloadFile(fileId) {
        window.open(`/api/download/${fileId}`, '_blank');
        this.showToast('info', 'Download started');
    }

    downloadCurrentFile() {
        if (this.currentPreviewFile) {
            this.downloadFile(this.currentPreviewFile.id);
        }
    }

    shareFile(fileId) {
        const file = this.files.find(f => f.id === fileId);
        if (!file) return;

        const shareUrl = `${window.location.origin}/api/share/${file.shareId}`;
        document.getElementById('share-link').value = shareUrl;
        document.getElementById('share-modal').classList.remove('hidden');
    }

    shareCurrentFile() {
        if (this.currentPreviewFile) {
            this.shareFile(this.currentPreviewFile.id);
        }
    }

    closeShareModal() {
        document.getElementById('share-modal').classList.add('hidden');
    }

    copyShareLink() {
        const linkInput = document.getElementById('share-link');
        linkInput.select();
        document.execCommand('copy');
        this.showToast('success', 'Link copied to clipboard');
    }

    async deleteFile(fileId) {
        if (!confirm('Are you sure you want to delete this file?')) return;

        try {
            const response = await fetch(`/api/delete/${fileId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error('Delete failed');
            }

            const result = await response.json();
            
            if (result.success) {
                this.showToast('success', 'File deleted successfully');
                await this.loadFiles();
                
                // Close preview if current file was deleted
                if (this.currentPreviewFile && this.currentPreviewFile.id === fileId) {
                    this.closePreview();
                }
            }
        } catch (error) {
            console.error('Delete error:', error);
            this.showToast('error', 'Failed to delete file');
        }
    }

    showToast(type, message) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="flex items-center">
                <i class="fas ${this.getToastIcon(type)} mr-2"></i>
                ${message}
            </div>
        `;

        container.appendChild(toast);

        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    getToastIcon(type) {
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        return icons[type] || icons.info;
    }

    showLoading(show) {
        const overlay = document.getElementById('loading-overlay');
        if (show) {
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }

    showContextMenu(event, file) {
        // Simple context menu implementation
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.innerHTML = `
            <div class="context-menu-item" onclick="app.previewFile(this.file)">
                <i class="fas fa-eye"></i> Preview
            </div>
            <div class="context-menu-item" onclick="app.downloadFile('${file.id}')">
                <i class="fas fa-download"></i> Download
            </div>
            <div class="context-menu-item" onclick="app.shareFile('${file.id}')">
                <i class="fas fa-share"></i> Share
            </div>
            <div class="context-menu-item" onclick="app.deleteFile('${file.id}')" style="color: #EF4444;">
                <i class="fas fa-trash"></i> Delete
            </div>
        `;

        menu.querySelector('.context-menu-item').file = file;
        menu.style.left = `${event.pageX}px`;
        menu.style.top = `${event.pageY}px`;

        document.body.appendChild(menu);

        // Remove menu on click outside
        setTimeout(() => {
            const removeMenu = () => {
                if (menu.parentNode) {
                    menu.remove();
                }
                document.removeEventListener('click', removeMenu);
            };
            document.addEventListener('click', removeMenu);
        }, 0);
    }

    // File Rename
    renameFile(fileId) {
        const file = this.files.find(f => f.id === fileId);
        if (!file) return;
        
        this.currentRenameFile = file;
        document.getElementById('rename-input').value = file.filename;
        document.getElementById('rename-modal').classList.remove('hidden');
        document.getElementById('rename-input').focus();
    }

    closeRenameModal() {
        document.getElementById('rename-modal').classList.add('hidden');
        this.currentRenameFile = null;
    }

    async confirmRename() {
        if (!this.currentRenameFile) return;
        
        const newName = document.getElementById('rename-input').value.trim();
        if (!newName || newName === this.currentRenameFile.filename) {
            this.closeRenameModal();
            return;
        }
        
        try {
            const response = await fetch(`/api/rename/${this.currentRenameFile.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: newName })
            });
            
            if (response.ok) {
                this.showToast('success', 'File renamed successfully');
                await this.loadFiles();
            } else {
                throw new Error('Rename failed');
            }
        } catch (error) {
            console.error('Rename error:', error);
            this.showToast('error', 'Failed to rename file');
        }
        
        this.closeRenameModal();
    }

    // Storage Dashboard
    async showStorageDashboard() {
        try {
            const response = await fetch('/api/storage-stats');
            const stats = await response.json();
            
            const content = document.getElementById('storage-content');
            content.innerHTML = this.generateStorageHTML(stats);
            document.getElementById('storage-modal').classList.remove('hidden');
        } catch (error) {
            console.error('Storage stats error:', error);
            this.showToast('error', 'Failed to load storage statistics');
        }
    }

    closeStorageModal() {
        document.getElementById('storage-modal').classList.add('hidden');
    }

    generateStorageHTML(stats) {
        const categories = Object.entries(stats.byCategory || {});
        const totalSize = this.formatFileSize(stats.totalSize || 0);
        
        return `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h4 class="font-semibold mb-3">Storage Overview</h4>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span>Total Files:</span>
                            <span class="font-medium">${stats.totalFiles || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span>Total Size:</span>
                            <span class="font-medium">${totalSize}</span>
                        </div>
                        <div class="flex justify-between">
                            <span>Average File Size:</span>
                            <span class="font-medium">${this.formatFileSize(stats.averageSize || 0)}</span>
                        </div>
                    </div>
                </div>
                
                <div>
                    <h4 class="font-semibold mb-3">By Category</h4>
                    <div class="space-y-2">
                        ${categories.map(([category, data]) => `
                            <div class="flex justify-between items-center">
                                <div class="flex items-center">
                                    <i class="${this.getFileIcon(category)} mr-2"></i>
                                    <span class="capitalize">${category}</span>
                                </div>
                                <div class="text-right">
                                    <div class="font-medium">${data.count} files</div>
                                    <div class="text-sm text-gray-500">${this.formatFileSize(data.size)}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    // Advanced Sharing
    togglePasswordField() {
        const checkbox = document.getElementById('password-protect');
        const passwordField = document.getElementById('share-password');
        passwordField.classList.toggle('hidden', !checkbox.checked);
    }

    toggleExpirationField() {
        const checkbox = document.getElementById('set-expiration');
        const dateField = document.getElementById('expiration-date');
        dateField.classList.toggle('hidden', !checkbox.checked);
    }

    async createAdvancedShare() {
        if (!this.currentPreviewFile) return;
        
        const password = document.getElementById('password-protect').checked 
            ? document.getElementById('share-password').value 
            : null;
        const expiration = document.getElementById('set-expiration').checked 
            ? document.getElementById('expiration-date').value 
            : null;
        
        try {
            const response = await fetch('/api/create-share', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fileId: this.currentPreviewFile.id,
                    password,
                    expiration
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                document.getElementById('share-link').value = `${window.location.origin}/api/share/${result.shareId}`;
                this.showToast('success', 'Advanced share link created');
            } else {
                throw new Error('Failed to create share link');
            }
        } catch (error) {
            console.error('Share creation error:', error);
            this.showToast('error', 'Failed to create share link');
        }
    }
}

// Initialize the app
const app = new MyDocsApp();