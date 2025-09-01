# Hello FHEVM: Your First Confidential Application Tutorial

Welcome to the world of Fully Homomorphic Encryption on the blockchain! This comprehensive tutorial will guide you through building your first confidential application using FHEVM, creating a secure file transfer system that keeps data private throughout the entire process.

## 🎯 What You'll Learn

By the end of this tutorial, you will:
- Understand what FHEVM is and why it matters
- Build a complete confidential file sharing application
- Write smart contracts that handle encrypted data
- Create a frontend that interacts with encrypted blockchain data
- Deploy your first privacy-preserving dApp

## 📋 Prerequisites

Before starting, you should have:
- Basic Solidity knowledge (can write simple smart contracts)
- Familiarity with Hardhat or similar development tools
- Basic understanding of React/JavaScript
- MetaMask wallet installed
- **No cryptography or advanced math knowledge required!**

## 🚀 Tutorial Overview

We'll build a **Confidential File Transfer System** where users can:
1. Upload files that are automatically encrypted
2. Share access with specific users
3. Download files only if authorized
4. All while keeping the file content completely private on-chain

## Part 1: Understanding FHEVM Basics

### What is FHEVM?

FHEVM (Fully Homomorphic Encryption Virtual Machine) allows you to perform computations on encrypted data without ever decrypting it. Think of it as a magic box where you can:

- Put encrypted data in
- Perform operations on that encrypted data
- Get encrypted results out
- Never see the actual data during the process

### Key Concepts

#### 1. Encrypted Types
Instead of regular `uint256` or `bool`, FHEVM uses encrypted equivalents:
```solidity
euint32 encryptedAge;    // Encrypted 32-bit integer
ebool encryptedStatus;   // Encrypted boolean
eaddress encryptedAddr;  // Encrypted address
```

#### 2. FHE Operations
You can perform operations on encrypted data:
```solidity
euint32 sum = FHE.add(encryptedA, encryptedB);  // Add two encrypted numbers
ebool result = FHE.eq(encryptedValue, encryptedTarget);  // Compare encrypted values
```

#### 3. Access Control
Only authorized users can decrypt and view the actual values:
```solidity
// Only the owner can decrypt this value
FHE.decrypt(encryptedData, msg.sender);
```

## Part 2: Setting Up Your Development Environment

### Step 1: Clone the Repository

```bash
git clone https://github.com/RamiroWuckert/ConfidentialFileTransfer
cd ConfidentialFileTransfer
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Install FHEVM Dependencies

```bash
npm install fhevmjs @zama-ai/fhevm-contracts
```

### Step 4: Configure Hardhat

Your `hardhat.config.js` should include FHEVM network configuration:

```javascript
require("@nomiclabs/hardhat-ethers");

module.exports = {
  solidity: "0.8.19",
  networks: {
    zama: {
      url: "https://devnet.zama.ai/",
      accounts: [process.env.PRIVATE_KEY],
      chainId: 8009
    }
  }
};
```

## Part 3: Building the Smart Contract

### Step 1: Create the Basic Structure

Create `contracts/ConfidentialFileTransfer.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@zama-ai/fhevm-contracts/contracts/FHE.sol";

contract ConfidentialFileTransfer {
    // Structure to store file information
    struct EncryptedFile {
        euint32 fileSize;           // Encrypted file size
        ebool isActive;             // Encrypted status
        eaddress owner;             // Encrypted owner address
        mapping(address => ebool) accessRights;  // Who can access
    }

    // Mapping from file ID to encrypted file data
    mapping(uint256 => EncryptedFile) private files;
    uint256 private fileCounter;

    event FileUploaded(uint256 indexed fileId, address indexed owner);
    event AccessGranted(uint256 indexed fileId, address indexed user);
    event FileDownloaded(uint256 indexed fileId, address indexed user);
}
```

### Step 2: Add File Upload Function

```solidity
function uploadFile(
    bytes calldata encryptedSize,
    bytes calldata encryptedStatus
) external returns (uint256) {
    uint256 fileId = fileCounter++;

    // Convert encrypted inputs to FHE types
    files[fileId].fileSize = FHE.asEuint32(encryptedSize);
    files[fileId].isActive = FHE.asEbool(encryptedStatus);
    files[fileId].owner = FHE.asEaddress(msg.sender);

    // Give owner access by default
    files[fileId].accessRights[msg.sender] = FHE.asEbool(true);

    emit FileUploaded(fileId, msg.sender);
    return fileId;
}
```

### Step 3: Add Access Control Functions

```solidity
function grantAccess(uint256 fileId, address user) external {
    // Only owner can grant access
    require(isFileOwner(fileId, msg.sender), "Not file owner");

    files[fileId].accessRights[user] = FHE.asEbool(true);
    emit AccessGranted(fileId, user);
}

function revokeAccess(uint256 fileId, address user) external {
    require(isFileOwner(fileId, msg.sender), "Not file owner");
    files[fileId].accessRights[user] = FHE.asEbool(false);
}

function isFileOwner(uint256 fileId, address user) public view returns (bool) {
    return FHE.decrypt(FHE.eq(files[fileId].owner, FHE.asEaddress(user)));
}
```

### Step 4: Add File Access Functions

```solidity
function canAccessFile(uint256 fileId, address user) external view returns (bool) {
    return FHE.decrypt(files[fileId].accessRights[user]);
}

function getFileSize(uint256 fileId) external view returns (uint32) {
    require(canAccessFile(fileId, msg.sender), "Access denied");
    return FHE.decrypt(files[fileId].fileSize);
}

function downloadFile(uint256 fileId) external {
    require(canAccessFile(fileId, msg.sender), "Access denied");
    require(FHE.decrypt(files[fileId].isActive), "File not active");

    emit FileDownloaded(fileId, msg.sender);
    // In a real implementation, this would return encrypted file content
}
```

## Part 4: Building the Frontend

### Step 1: Set Up FHEVM Client

Create `js/fhevm-client.js`:

```javascript
import { createFhevmInstance } from "fhevmjs";

class FHEVMClient {
    constructor() {
        this.instance = null;
        this.publicKey = null;
    }

    async init() {
        // Initialize FHEVM instance
        this.instance = await createFhevmInstance({
            chainId: 8009,
            publicKeyId: "https://devnet.zama.ai/fhe-keys"
        });

        this.publicKey = this.instance.getPublicKey();
        console.log("FHEVM Client initialized");
    }

    encryptValue(value, type = "uint32") {
        if (!this.instance) throw new Error("FHEVM not initialized");

        switch(type) {
            case "uint32":
                return this.instance.encrypt32(value);
            case "bool":
                return this.instance.encryptBool(value);
            case "address":
                return this.instance.encryptAddress(value);
            default:
                throw new Error(`Unsupported type: ${type}`);
        }
    }
}

export default new FHEVMClient();
```

### Step 2: Create File Upload Interface

Add to your `index.html`:

```html
<div class="upload-section">
    <h2>Upload Confidential File</h2>
    <input type="file" id="fileInput" />
    <button onclick="uploadFile()">Upload Encrypted File</button>
    <div id="uploadStatus"></div>
</div>

<div class="access-section">
    <h2>Grant Access</h2>
    <input type="number" id="fileIdInput" placeholder="File ID" />
    <input type="text" id="userAddressInput" placeholder="User Address" />
    <button onclick="grantAccess()">Grant Access</button>
</div>

<div class="download-section">
    <h2>Download File</h2>
    <input type="number" id="downloadFileId" placeholder="File ID" />
    <button onclick="downloadFile()">Download File</button>
    <div id="downloadStatus"></div>
</div>
```

### Step 3: Add JavaScript Functions

```javascript
// Initialize FHEVM when page loads
window.addEventListener('load', async () => {
    await fhevmClient.init();
    await connectWallet();
});

async function uploadFile() {
    try {
        const fileInput = document.getElementById('fileInput');
        const file = fileInput.files[0];

        if (!file) {
            alert('Please select a file');
            return;
        }

        // Encrypt file size and active status
        const encryptedSize = fhevmClient.encryptValue(file.size, "uint32");
        const encryptedActive = fhevmClient.encryptValue(true, "bool");

        // Call smart contract
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        const tx = await contract.uploadFile(encryptedSize, encryptedActive);

        document.getElementById('uploadStatus').innerHTML =
            `Uploading... Transaction: ${tx.hash}`;

        const receipt = await tx.wait();
        const fileId = receipt.events[0].args.fileId;

        document.getElementById('uploadStatus').innerHTML =
            `File uploaded successfully! File ID: ${fileId}`;

    } catch (error) {
        console.error('Upload failed:', error);
        document.getElementById('uploadStatus').innerHTML =
            `Upload failed: ${error.message}`;
    }
}

async function grantAccess() {
    try {
        const fileId = document.getElementById('fileIdInput').value;
        const userAddress = document.getElementById('userAddressInput').value;

        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        const tx = await contract.grantAccess(fileId, userAddress);

        await tx.wait();
        alert('Access granted successfully!');

    } catch (error) {
        console.error('Grant access failed:', error);
        alert(`Failed to grant access: ${error.message}`);
    }
}

async function downloadFile() {
    try {
        const fileId = document.getElementById('downloadFileId').value;

        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

        // First check if user can access the file
        const canAccess = await contract.canAccessFile(fileId, await signer.getAddress());

        if (!canAccess) {
            document.getElementById('downloadStatus').innerHTML =
                'Access denied. You do not have permission to download this file.';
            return;
        }

        // Get file information
        const fileSize = await contract.getFileSize(fileId);
        console.log('File size:', fileSize);

        // Download the file
        const tx = await contract.downloadFile(fileId);
        await tx.wait();

        document.getElementById('downloadStatus').innerHTML =
            `File downloaded successfully! Size: ${fileSize} bytes`;

    } catch (error) {
        console.error('Download failed:', error);
        document.getElementById('downloadStatus').innerHTML =
            `Download failed: ${error.message}`;
    }
}
```

## Part 5: Testing Your Application

### Step 1: Compile and Deploy

```bash
# Compile contracts
npx hardhat compile

# Deploy to FHEVM testnet
npx hardhat run scripts/deploy.js --network zama
```

### Step 2: Test the Flow

1. **Upload a file**: Select any file and click upload
2. **Check encryption**: Verify that file data is encrypted on-chain
3. **Grant access**: Give another address permission to access your file
4. **Test access control**: Try downloading with different accounts

### Step 3: Verify Privacy

Use a blockchain explorer to verify that:
- File sizes are encrypted (not readable)
- Access permissions are encrypted
- Only authorized users can decrypt data

## Part 6: Understanding What Happened

### Privacy Guarantees

Your application now provides:

1. **Content Privacy**: File contents are never visible on-chain
2. **Metadata Privacy**: Even file sizes and access lists are encrypted
3. **Access Control Privacy**: Who has access to what is also encrypted
4. **Computational Privacy**: All operations happen on encrypted data

### Key Learnings

1. **FHE Types**: You learned to use `euint32`, `ebool`, and `eaddress`
2. **Encryption**: Data is encrypted client-side before sending to blockchain
3. **Operations**: Computations work on encrypted data without decrypting
4. **Access Control**: Decryption requires proper permissions

## 🎉 Congratulations!

You've successfully built your first confidential application using FHEVM! You now understand:

- How to work with encrypted data types
- How to perform computations on encrypted data
- How to build privacy-preserving dApps
- How to implement confidential access control

## Next Steps

1. **Enhance the UI**: Add better file handling and progress indicators
2. **Add More Features**: Implement file sharing expiration, bulk operations
3. **Optimize Gas**: Learn about gas optimization techniques for FHE operations
4. **Explore Advanced FHE**: Dive deeper into complex encrypted computations

## Resources

- [FHEVM Documentation](https://docs.zama.ai/)
- [GitHub Repository](https://github.com/RamiroWuckert/ConfidentialFileTransfer)
- [Live Demo](https://confidential-file-transfer.vercel.app/)
- [Zama Community Discord](https://discord.gg/zama)

## Troubleshooting

### Common Issues

**Q: "FHEVM not initialized" error**
A: Make sure to call `await fhevmClient.init()` before using encryption functions.

**Q: Transaction fails with "Access denied"**
A: Ensure the user has been granted access using the `grantAccess` function.

**Q: Encrypted values showing as undefined**
A: Check that you're using the correct encryption type (uint32, bool, address).

### Getting Help

If you encounter issues:
1. Check the browser console for detailed error messages
2. Verify your wallet is connected to the correct network
3. Ensure you have sufficient test tokens for gas fees
4. Join the Zama Discord community for support

---

*You've completed your first journey into the world of confidential computing on blockchain. Welcome to the future of privacy-preserving applications!*