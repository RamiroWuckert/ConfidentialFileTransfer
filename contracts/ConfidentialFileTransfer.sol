// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint32, euint64, ebool } from "@fhevm/solidity/lib/FHE.sol";
import { SepoliaConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract ConfidentialFileTransfer is SepoliaConfig {

    address public owner;
    uint256 public totalFiles;

    struct EncryptedFile {
        bytes32 fileHash;
        euint32 encryptedSize;
        euint64 encryptedTimestamp;
        address uploader;
        address[] authorizedUsers;
        bool isActive;
        string encryptedMetadata;
        mapping(address => bool) hasAccess;
        mapping(address => bool) hasDownloaded;
        uint256 downloadCount;
        uint256 expirationTime;
    }

    struct FileShare {
        uint256 fileId;
        address recipient;
        euint64 shareTimestamp;
        bool isRevoked;
        uint256 accessLevel;
    }

    mapping(uint256 => EncryptedFile) public files;
    mapping(address => uint256[]) public userFiles;
    mapping(address => uint256[]) public sharedWithUser;
    mapping(uint256 => FileShare[]) public fileShares;

    event FileUploaded(
        uint256 indexed fileId,
        address indexed uploader,
        bytes32 fileHash
    );

    event FileShared(
        uint256 indexed fileId,
        address indexed sharedBy,
        address indexed sharedWith,
        uint256 accessLevel
    );

    event FileAccessed(
        uint256 indexed fileId,
        address indexed accessor,
        uint256 timestamp
    );

    event FileRevoked(
        uint256 indexed fileId,
        address indexed revokedBy,
        address indexed revokedFrom
    );

    event FileDeleted(
        uint256 indexed fileId,
        address indexed deletedBy
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    modifier onlyFileOwner(uint256 _fileId) {
        require(files[_fileId].uploader == msg.sender, "Not file owner");
        _;
    }

    modifier fileExists(uint256 _fileId) {
        require(files[_fileId].isActive, "File does not exist or inactive");
        _;
    }

    modifier hasFileAccess(uint256 _fileId) {
        require(
            files[_fileId].uploader == msg.sender ||
            files[_fileId].hasAccess[msg.sender],
            "No access to this file"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        totalFiles = 0;
    }

    function uploadFile(
        bytes32 _fileHash,
        uint32 _fileSize,
        string calldata _encryptedMetadata,
        uint256 _expirationHours
    ) external returns (uint256) {
        require(_fileHash != bytes32(0), "Invalid file hash");
        require(_fileSize > 0, "File size must be greater than 0");

        totalFiles++;
        uint256 fileId = totalFiles;

        euint32 encryptedSize = FHE.asEuint32(_fileSize);
        euint64 encryptedTimestamp = FHE.asEuint64(uint64(block.timestamp));

        EncryptedFile storage newFile = files[fileId];
        newFile.fileHash = _fileHash;
        newFile.encryptedSize = encryptedSize;
        newFile.encryptedTimestamp = encryptedTimestamp;
        newFile.uploader = msg.sender;
        newFile.isActive = true;
        newFile.encryptedMetadata = _encryptedMetadata;
        newFile.downloadCount = 0;
        newFile.expirationTime = _expirationHours > 0 ?
            block.timestamp + (_expirationHours * 1 hours) : 0;

        userFiles[msg.sender].push(fileId);

        FHE.allowThis(encryptedSize);
        FHE.allowThis(encryptedTimestamp);
        FHE.allow(encryptedSize, msg.sender);
        FHE.allow(encryptedTimestamp, msg.sender);

        emit FileUploaded(fileId, msg.sender, _fileHash);

        return fileId;
    }

    function shareFile(
        uint256 _fileId,
        address _recipient,
        uint256 _accessLevel
    ) external fileExists(_fileId) onlyFileOwner(_fileId) {
        require(_recipient != address(0), "Invalid recipient");
        require(_recipient != msg.sender, "Cannot share with yourself");
        require(!files[_fileId].hasAccess[_recipient], "Already shared with this user");
        require(_accessLevel > 0 && _accessLevel <= 3, "Invalid access level");

        if (files[_fileId].expirationTime > 0) {
            require(block.timestamp < files[_fileId].expirationTime, "File has expired");
        }

        files[_fileId].hasAccess[_recipient] = true;
        files[_fileId].authorizedUsers.push(_recipient);
        sharedWithUser[_recipient].push(_fileId);

        euint64 shareTimestamp = FHE.asEuint64(uint64(block.timestamp));

        FileShare memory newShare = FileShare({
            fileId: _fileId,
            recipient: _recipient,
            shareTimestamp: shareTimestamp,
            isRevoked: false,
            accessLevel: _accessLevel
        });

        fileShares[_fileId].push(newShare);

        FHE.allowThis(shareTimestamp);
        FHE.allow(shareTimestamp, _recipient);
        FHE.allow(files[_fileId].encryptedSize, _recipient);
        FHE.allow(files[_fileId].encryptedTimestamp, _recipient);

        emit FileShared(_fileId, msg.sender, _recipient, _accessLevel);
    }

    function accessFile(uint256 _fileId) external
        fileExists(_fileId)
        hasFileAccess(_fileId)
        returns (bytes32, string memory) {

        if (files[_fileId].expirationTime > 0) {
            require(block.timestamp < files[_fileId].expirationTime, "File has expired");
        }

        if (!files[_fileId].hasDownloaded[msg.sender]) {
            files[_fileId].hasDownloaded[msg.sender] = true;
            files[_fileId].downloadCount++;
        }

        emit FileAccessed(_fileId, msg.sender, block.timestamp);

        return (files[_fileId].fileHash, files[_fileId].encryptedMetadata);
    }

    function revokeAccess(uint256 _fileId, address _user) external
        fileExists(_fileId)
        onlyFileOwner(_fileId) {
        require(files[_fileId].hasAccess[_user], "User does not have access");

        files[_fileId].hasAccess[_user] = false;

        for (uint i = 0; i < fileShares[_fileId].length; i++) {
            if (fileShares[_fileId][i].recipient == _user && !fileShares[_fileId][i].isRevoked) {
                fileShares[_fileId][i].isRevoked = true;
                break;
            }
        }

        emit FileRevoked(_fileId, msg.sender, _user);
    }

    function deleteFile(uint256 _fileId) external
        fileExists(_fileId)
        onlyFileOwner(_fileId) {

        files[_fileId].isActive = false;

        for (uint i = 0; i < files[_fileId].authorizedUsers.length; i++) {
            address user = files[_fileId].authorizedUsers[i];
            files[_fileId].hasAccess[user] = false;
        }

        emit FileDeleted(_fileId, msg.sender);
    }

    function getFileInfo(uint256 _fileId) external view
        fileExists(_fileId)
        hasFileAccess(_fileId)
        returns (
            bytes32 fileHash,
            address uploader,
            uint256 downloadCount,
            uint256 expirationTime,
            bool hasExpired
        ) {

        EncryptedFile storage file = files[_fileId];
        bool expired = file.expirationTime > 0 && block.timestamp >= file.expirationTime;

        return (
            file.fileHash,
            file.uploader,
            file.downloadCount,
            file.expirationTime,
            expired
        );
    }

    function getUserFiles(address _user) external view returns (uint256[] memory) {
        return userFiles[_user];
    }

    function getSharedFiles(address _user) external view returns (uint256[] memory) {
        return sharedWithUser[_user];
    }

    function getFileShares(uint256 _fileId) external view
        onlyFileOwner(_fileId)
        returns (FileShare[] memory) {
        return fileShares[_fileId];
    }

    function hasAccessToFile(uint256 _fileId, address _user) external view returns (bool) {
        if (!files[_fileId].isActive) return false;
        if (files[_fileId].expirationTime > 0 && block.timestamp >= files[_fileId].expirationTime) return false;

        return files[_fileId].uploader == _user || files[_fileId].hasAccess[_user];
    }

    function isFileExpired(uint256 _fileId) external view returns (bool) {
        if (!files[_fileId].isActive) return true;
        if (files[_fileId].expirationTime == 0) return false;

        return block.timestamp >= files[_fileId].expirationTime;
    }

    function extendFileExpiration(uint256 _fileId, uint256 _additionalHours) external
        fileExists(_fileId)
        onlyFileOwner(_fileId) {
        require(_additionalHours > 0, "Additional hours must be greater than 0");

        if (files[_fileId].expirationTime == 0) {
            files[_fileId].expirationTime = block.timestamp + (_additionalHours * 1 hours);
        } else {
            files[_fileId].expirationTime += (_additionalHours * 1 hours);
        }
    }

    function getActiveFilesCount() external view returns (uint256) {
        uint256 activeCount = 0;
        for (uint256 i = 1; i <= totalFiles; i++) {
            if (files[i].isActive) {
                bool expired = files[i].expirationTime > 0 && block.timestamp >= files[i].expirationTime;
                if (!expired) {
                    activeCount++;
                }
            }
        }
        return activeCount;
    }

    function cleanup() external onlyOwner {
        for (uint256 i = 1; i <= totalFiles; i++) {
            if (files[i].isActive && files[i].expirationTime > 0 && block.timestamp >= files[i].expirationTime) {
                files[i].isActive = false;
            }
        }
    }
}