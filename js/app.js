// Global variables
let provider;
let signer;
let contract;
let userAddress;

// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    // Check if ethers.js is loaded
    if (typeof ethers === 'undefined') {
        showNotification('Ethers.js library failed to load. Please refresh the page.', 'error');
        console.error('Ethers.js is not loaded');
        return;
    }

    initializeEventListeners();

    // Check if MetaMask is already connected
    if (typeof window.ethereum !== 'undefined') {
        try {
            const accounts = await window.ethereum.request({ method: 'eth_accounts' });
            if (accounts.length > 0) {
                await connectWallet();
            }
        } catch (error) {
            console.log('Not connected to MetaMask');
        }
    }
});

// Initialize event listeners
function initializeEventListeners() {
    // Wallet connection
    document.getElementById('connect-btn').addEventListener('click', connectWallet);
    document.getElementById('disconnect-btn').addEventListener('click', disconnectWallet);

    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Upload form
    document.getElementById('upload-form').addEventListener('submit', uploadFile);
    document.getElementById('file-input').addEventListener('change', handleFileSelect);

    // Share form
    document.getElementById('share-form').addEventListener('submit', shareFile);

    // Modal controls
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModal);
    });
    document.getElementById('modal-close').addEventListener('click', closeModal);

    // Cleanup button
    document.getElementById('cleanup-btn').addEventListener('click', cleanupFiles);

    // Notification close
    document.getElementById('notification-close').addEventListener('click', closeNotification);

    // Click outside modal to close
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal();
        }
    });
}

// Wallet Functions
async function connectWallet() {
    if (typeof ethers === 'undefined') {
        showNotification('Ethers.js library is not loaded. Please refresh the page.', 'error');
        return;
    }

    if (typeof window.ethereum === 'undefined') {
        showNotification('MetaMask is not installed. Please install MetaMask to continue.', 'error');
        return;
    }

    try {
        showLoading('Connecting to wallet...');

        // Request account access
        await window.ethereum.request({ method: 'eth_requestAccounts' });

        // Switch to Sepolia if not already connected
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: SEPOLIA_CHAIN_ID }],
            });
        } catch (switchError) {
            if (switchError.code === 4902) {
                await window.ethereum.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                        chainId: SEPOLIA_CHAIN_ID,
                        chainName: 'Sepolia Test Network',
                        nativeCurrency: {
                            name: 'SepoliaETH',
                            symbol: 'SEP',
                            decimals: 18
                        },
                        rpcUrls: ['https://sepolia.infura.io/v3/'],
                        blockExplorerUrls: ['https://sepolia.etherscan.io/']
                    }]
                });
            }
        }

        // Initialize provider and signer
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        userAddress = await signer.getAddress();

        // Initialize contract
        contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

        // Update UI
        document.getElementById('wallet-address').textContent =
            userAddress.slice(0, 6) + '...' + userAddress.slice(-4);
        document.getElementById('wallet-info').classList.remove('hidden');
        document.getElementById('connect-btn').classList.add('hidden');
        document.getElementById('app-content').classList.remove('hidden');

        // Load initial data
        await loadUserData();

        showNotification('Wallet connected successfully!', 'success');
        hideLoading();

    } catch (error) {
        console.error('Error connecting wallet:', error);
        showNotification('Failed to connect wallet: ' + error.message, 'error');
        hideLoading();
    }
}

async function disconnectWallet() {
    provider = null;
    signer = null;
    contract = null;
    userAddress = null;

    document.getElementById('wallet-info').classList.add('hidden');
    document.getElementById('connect-btn').classList.remove('hidden');
    document.getElementById('app-content').classList.add('hidden');

    showNotification('Wallet disconnected', 'success');
}

// Tab Functions
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    // Load tab-specific data
    switch(tabName) {
        case 'files':
            loadMyFiles();
            break;
        case 'shared':
            loadSharedFiles();
            break;
        case 'manage':
            loadStatistics();
            break;
    }
}

// File Upload Functions
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        const fileInfo = document.getElementById('file-info');
        fileInfo.innerHTML = `
            <strong>Selected:</strong> ${file.name}<br>
            <strong>Size:</strong> ${formatFileSize(file.size)}<br>
            <strong>Type:</strong> ${file.type || 'Unknown'}
        `;
        fileInfo.style.display = 'block';
    }
}

async function uploadFile(event) {
    event.preventDefault();

    const fileInput = document.getElementById('file-input');
    const description = document.getElementById('file-description').value;
    const expirationHours = parseInt(document.getElementById('expiration-hours').value);

    if (!fileInput.files[0]) {
        showNotification('Please select a file to upload', 'error');
        return;
    }

    const file = fileInput.files[0];

    try {
        showLoading('Uploading file...');

        // Create file hash (simplified - in production you'd use proper file content hashing)
        const fileHash = ethers.utils.keccak256(
            ethers.utils.toUtf8Bytes(file.name + file.size + Date.now())
        );

        // Encrypt metadata (simplified - in production you'd use proper encryption)
        const encryptedMetadata = JSON.stringify({
            name: file.name,
            type: file.type,
            description: description,
            uploadTime: Date.now()
        });

        // Upload to contract
        const tx = await contract.uploadFile(
            fileHash,
            file.size,
            encryptedMetadata,
            expirationHours
        );

        await tx.wait();

        // Reset form
        document.getElementById('upload-form').reset();
        document.getElementById('file-info').style.display = 'none';

        showNotification('File uploaded successfully!', 'success');

        // Refresh files list if on files tab
        if (document.getElementById('files-tab').classList.contains('active')) {
            await loadMyFiles();
        }

        hideLoading();

    } catch (error) {
        console.error('Error uploading file:', error);
        showNotification('Failed to upload file: ' + error.message, 'error');
        hideLoading();
    }
}

// File Management Functions
async function loadMyFiles() {
    try {
        const filesList = document.getElementById('my-files-list');
        filesList.innerHTML = '<div class="loading">Loading your files...</div>';

        const userFiles = await contract.getUserFiles(userAddress);

        if (userFiles.length === 0) {
            filesList.innerHTML = '<div class="text-center text-muted">No files uploaded yet</div>';
            return;
        }

        let filesHtml = '';

        for (let i = 0; i < userFiles.length; i++) {
            const fileId = userFiles[i];
            const fileInfo = await contract.getFileInfo(fileId);
            const fileData = await contract.files(fileId);

            if (!fileData.isActive) continue;

            let metadata;
            try {
                metadata = JSON.parse(fileData.encryptedMetadata);
            } catch {
                metadata = { name: 'Unknown File', type: '', description: '' };
            }

            const isExpired = fileInfo.hasExpired;
            const expirationDate = fileInfo.expirationTime.toNumber() > 0 ?
                new Date(fileInfo.expirationTime.toNumber() * 1000).toLocaleString() : 'Never';

            filesHtml += `
                <div class="file-item ${isExpired ? 'expired' : ''}">
                    <div class="file-info-section">
                        <div class="file-name">${metadata.name}</div>
                        <div class="file-meta">
                            <span><i class="fas fa-download"></i> ${fileInfo.downloadCount} downloads</span>
                            <span><i class="fas fa-clock"></i> Expires: ${expirationDate}</span>
                            ${isExpired ? '<span style="color: #dc3545;"><i class="fas fa-exclamation-triangle"></i> Expired</span>' : ''}
                        </div>
                    </div>
                    <div class="file-actions">
                        <button class="btn btn-primary" onclick="viewFileDetails(${fileId})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn btn-secondary" onclick="openShareModal(${fileId})">
                            <i class="fas fa-share"></i> Share
                        </button>
                        <button class="btn btn-danger" onclick="deleteFile(${fileId})">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
        }

        filesList.innerHTML = filesHtml;

    } catch (error) {
        console.error('Error loading files:', error);
        document.getElementById('my-files-list').innerHTML =
            '<div class="text-center text-muted">Error loading files</div>';
    }
}

async function loadSharedFiles() {
    try {
        const filesList = document.getElementById('shared-files-list');
        filesList.innerHTML = '<div class="loading">Loading shared files...</div>';

        const sharedFiles = await contract.getSharedFiles(userAddress);

        if (sharedFiles.length === 0) {
            filesList.innerHTML = '<div class="text-center text-muted">No files shared with you</div>';
            return;
        }

        let filesHtml = '';

        for (let i = 0; i < sharedFiles.length; i++) {
            const fileId = sharedFiles[i];
            const hasAccess = await contract.hasAccessToFile(fileId, userAddress);

            if (!hasAccess) continue;

            const fileInfo = await contract.getFileInfo(fileId);
            const fileData = await contract.files(fileId);

            let metadata;
            try {
                metadata = JSON.parse(fileData.encryptedMetadata);
            } catch {
                metadata = { name: 'Unknown File', type: '', description: '' };
            }

            const isExpired = fileInfo.hasExpired;
            const expirationDate = fileInfo.expirationTime.toNumber() > 0 ?
                new Date(fileInfo.expirationTime.toNumber() * 1000).toLocaleString() : 'Never';

            filesHtml += `
                <div class="file-item ${isExpired ? 'expired' : ''}">
                    <div class="file-info-section">
                        <div class="file-name">${metadata.name}</div>
                        <div class="file-meta">
                            <span><i class="fas fa-user"></i> ${fileInfo.uploader.slice(0, 6)}...${fileInfo.uploader.slice(-4)}</span>
                            <span><i class="fas fa-download"></i> ${fileInfo.downloadCount} downloads</span>
                            <span><i class="fas fa-clock"></i> Expires: ${expirationDate}</span>
                            ${isExpired ? '<span style="color: #dc3545;"><i class="fas fa-exclamation-triangle"></i> Expired</span>' : ''}
                        </div>
                    </div>
                    <div class="file-actions">
                        <button class="btn btn-primary" onclick="viewFileDetails(${fileId})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn btn-secondary" onclick="accessFile(${fileId})">
                            <i class="fas fa-download"></i> Access
                        </button>
                    </div>
                </div>
            `;
        }

        filesList.innerHTML = filesHtml;

    } catch (error) {
        console.error('Error loading shared files:', error);
        document.getElementById('shared-files-list').innerHTML =
            '<div class="text-center text-muted">Error loading shared files</div>';
    }
}

async function accessFile(fileId) {
    try {
        showLoading('Accessing file...');

        const tx = await contract.accessFile(fileId);
        const receipt = await tx.wait();

        // Find the FileAccessed event
        const event = receipt.events.find(e => e.event === 'FileAccessed');
        if (event) {
            showNotification('File accessed successfully!', 'success');
        }

        hideLoading();

    } catch (error) {
        console.error('Error accessing file:', error);
        showNotification('Failed to access file: ' + error.message, 'error');
        hideLoading();
    }
}

async function deleteFile(fileId) {
    if (!confirm('Are you sure you want to delete this file? This action cannot be undone.')) {
        return;
    }

    try {
        showLoading('Deleting file...');

        const tx = await contract.deleteFile(fileId);
        await tx.wait();

        showNotification('File deleted successfully!', 'success');
        await loadMyFiles();
        hideLoading();

    } catch (error) {
        console.error('Error deleting file:', error);
        showNotification('Failed to delete file: ' + error.message, 'error');
        hideLoading();
    }
}

// Modal Functions
async function viewFileDetails(fileId) {
    try {
        const fileInfo = await contract.getFileInfo(fileId);
        const fileData = await contract.files(fileId);

        let metadata;
        try {
            metadata = JSON.parse(fileData.encryptedMetadata);
        } catch {
            metadata = { name: 'Unknown File', type: '', description: '', uploadTime: 0 };
        }

        const isExpired = fileInfo.hasExpired;
        const expirationDate = fileInfo.expirationTime.toNumber() > 0 ?
            new Date(fileInfo.expirationTime.toNumber() * 1000).toLocaleString() : 'Never expires';
        const uploadDate = metadata.uploadTime ?
            new Date(metadata.uploadTime).toLocaleString() : 'Unknown';

        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <div class="file-details">
                <h3>${metadata.name}</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <strong>File ID:</strong> ${fileId}
                    </div>
                    <div class="detail-item">
                        <strong>Type:</strong> ${metadata.type || 'Unknown'}
                    </div>
                    <div class="detail-item">
                        <strong>Description:</strong> ${metadata.description || 'No description'}
                    </div>
                    <div class="detail-item">
                        <strong>Uploader:</strong> ${fileInfo.uploader}
                    </div>
                    <div class="detail-item">
                        <strong>Upload Date:</strong> ${uploadDate}
                    </div>
                    <div class="detail-item">
                        <strong>Downloads:</strong> ${fileInfo.downloadCount}
                    </div>
                    <div class="detail-item">
                        <strong>Expiration:</strong> ${expirationDate}
                    </div>
                    <div class="detail-item">
                        <strong>Status:</strong>
                        <span style="color: ${isExpired ? '#dc3545' : '#28a745'};">
                            ${isExpired ? 'Expired' : 'Active'}
                        </span>
                    </div>
                    <div class="detail-item">
                        <strong>File Hash:</strong>
                        <code style="word-break: break-all;">${fileData.fileHash}</code>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modal-title').textContent = 'File Details';
        document.getElementById('file-modal').style.display = 'block';

    } catch (error) {
        console.error('Error loading file details:', error);
        showNotification('Failed to load file details: ' + error.message, 'error');
    }
}

function openShareModal(fileId) {
    document.getElementById('share-file-id').value = fileId;
    document.getElementById('recipient-address').value = '';
    document.getElementById('access-level').value = '1';
    document.getElementById('share-modal').style.display = 'block';
}

async function shareFile(event) {
    event.preventDefault();

    const fileId = document.getElementById('share-file-id').value;
    const recipientAddress = document.getElementById('recipient-address').value;
    const accessLevel = document.getElementById('access-level').value;

    if (!ethers.utils.isAddress(recipientAddress)) {
        showNotification('Invalid recipient address', 'error');
        return;
    }

    try {
        showLoading('Sharing file...');

        const tx = await contract.shareFile(fileId, recipientAddress, accessLevel);
        await tx.wait();

        closeModal();
        showNotification('File shared successfully!', 'success');
        hideLoading();

    } catch (error) {
        console.error('Error sharing file:', error);
        showNotification('Failed to share file: ' + error.message, 'error');
        hideLoading();
    }
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
}

// Statistics and Management
async function loadStatistics() {
    try {
        const totalFiles = await contract.totalFiles();
        const activeFiles = await contract.getActiveFilesCount();
        const userFiles = await contract.getUserFiles(userAddress);
        const sharedFiles = await contract.getSharedFiles(userAddress);

        document.getElementById('total-files').textContent = userFiles.length;
        document.getElementById('shared-files').textContent = sharedFiles.length;

        // Calculate total downloads for user's files
        let totalDownloads = 0;
        for (let i = 0; i < userFiles.length; i++) {
            const fileInfo = await contract.getFileInfo(userFiles[i]);
            totalDownloads += fileInfo.downloadCount.toNumber();
        }

        document.getElementById('total-downloads').textContent = totalDownloads;

    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

async function cleanupFiles() {
    try {
        showLoading('Cleaning up expired files...');

        const tx = await contract.cleanup();
        await tx.wait();

        showNotification('Cleanup completed successfully!', 'success');
        await loadStatistics();
        hideLoading();

    } catch (error) {
        console.error('Error during cleanup:', error);
        showNotification('Failed to cleanup files: ' + error.message, 'error');
        hideLoading();
    }
}

// Utility Functions
async function loadUserData() {
    if (document.getElementById('files-tab').classList.contains('active')) {
        await loadMyFiles();
    }
    if (document.getElementById('shared-tab').classList.contains('active')) {
        await loadSharedFiles();
    }
    if (document.getElementById('manage-tab').classList.contains('active')) {
        await loadStatistics();
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function showLoading(text = 'Processing...') {
    document.getElementById('loading-text').textContent = text;
    document.getElementById('loading-overlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loading-overlay').classList.add('hidden');
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notification-text');

    notification.className = `notification ${type}`;
    notificationText.textContent = message;
    notification.classList.remove('hidden');

    // Auto-hide after 5 seconds
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 5000);
}

function closeNotification() {
    document.getElementById('notification').classList.add('hidden');
}

// Handle account changes
if (typeof window.ethereum !== 'undefined') {
    window.ethereum.on('accountsChanged', async (accounts) => {
        if (accounts.length === 0) {
            await disconnectWallet();
        } else if (userAddress && accounts[0] !== userAddress) {
            await connectWallet();
        }
    });

    window.ethereum.on('chainChanged', (chainId) => {
        if (chainId !== SEPOLIA_CHAIN_ID) {
            showNotification('Please switch to Sepolia network', 'warning');
        }
    });
}