// Contract Configuration
const CONTRACT_ADDRESS = "0xDd2226d7C093bd8a22275F4f622599D8A5dE49E2";
const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111 in hex

// Contract ABI
const CONTRACT_ABI = [
    {
        "inputs": [],
        "stateMutability": "nonpayable",
        "type": "constructor"
    },
    {
        "anonymous": false,
        "inputs": [
            {
                "indexed": true,
                "internalType": "uint256",
                "name": "fileId",
                "type": "uint256"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "accessor",
                "type": "address"
            },
            {
                "indexed": false,
                "internalType": "uint256",
                "name": "timestamp",
                "type": "uint256"
            }
        ],
        "name": "FileAccessed",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            {
                "indexed": true,
                "internalType": "uint256",
                "name": "fileId",
                "type": "uint256"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "deletedBy",
                "type": "address"
            }
        ],
        "name": "FileDeleted",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            {
                "indexed": true,
                "internalType": "uint256",
                "name": "fileId",
                "type": "uint256"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "revokedBy",
                "type": "address"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "revokedFrom",
                "type": "address"
            }
        ],
        "name": "FileRevoked",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            {
                "indexed": true,
                "internalType": "uint256",
                "name": "fileId",
                "type": "uint256"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "sharedBy",
                "type": "address"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "sharedWith",
                "type": "address"
            },
            {
                "indexed": false,
                "internalType": "uint256",
                "name": "accessLevel",
                "type": "uint256"
            }
        ],
        "name": "FileShared",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            {
                "indexed": true,
                "internalType": "uint256",
                "name": "fileId",
                "type": "uint256"
            },
            {
                "indexed": true,
                "internalType": "address",
                "name": "uploader",
                "type": "address"
            },
            {
                "indexed": false,
                "internalType": "bytes32",
                "name": "fileHash",
                "type": "bytes32"
            }
        ],
        "name": "FileUploaded",
        "type": "event"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            }
        ],
        "name": "accessFile",
        "outputs": [
            {
                "internalType": "bytes32",
                "name": "",
                "type": "bytes32"
            },
            {
                "internalType": "string",
                "name": "",
                "type": "string"
            }
        ],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "cleanup",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            }
        ],
        "name": "deleteFile",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            },
            {
                "internalType": "uint256",
                "name": "_additionalHours",
                "type": "uint256"
            }
        ],
        "name": "extendFileExpiration",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "",
                "type": "uint256"
            }
        ],
        "name": "files",
        "outputs": [
            {
                "internalType": "bytes32",
                "name": "fileHash",
                "type": "bytes32"
            },
            {
                "internalType": "address",
                "name": "uploader",
                "type": "address"
            },
            {
                "internalType": "bool",
                "name": "isActive",
                "type": "bool"
            },
            {
                "internalType": "string",
                "name": "encryptedMetadata",
                "type": "string"
            },
            {
                "internalType": "uint256",
                "name": "downloadCount",
                "type": "uint256"
            },
            {
                "internalType": "uint256",
                "name": "expirationTime",
                "type": "uint256"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "getActiveFilesCount",
        "outputs": [
            {
                "internalType": "uint256",
                "name": "",
                "type": "uint256"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            }
        ],
        "name": "getFileInfo",
        "outputs": [
            {
                "internalType": "bytes32",
                "name": "fileHash",
                "type": "bytes32"
            },
            {
                "internalType": "address",
                "name": "uploader",
                "type": "address"
            },
            {
                "internalType": "uint256",
                "name": "downloadCount",
                "type": "uint256"
            },
            {
                "internalType": "uint256",
                "name": "expirationTime",
                "type": "uint256"
            },
            {
                "internalType": "bool",
                "name": "hasExpired",
                "type": "bool"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            }
        ],
        "name": "getFileShares",
        "outputs": [
            {
                "components": [
                    {
                        "internalType": "uint256",
                        "name": "fileId",
                        "type": "uint256"
                    },
                    {
                        "internalType": "address",
                        "name": "recipient",
                        "type": "address"
                    },
                    {
                        "internalType": "bool",
                        "name": "isRevoked",
                        "type": "bool"
                    },
                    {
                        "internalType": "uint256",
                        "name": "accessLevel",
                        "type": "uint256"
                    }
                ],
                "internalType": "struct ConfidentialFileTransfer.FileShare[]",
                "name": "",
                "type": "tuple[]"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "address",
                "name": "_user",
                "type": "address"
            }
        ],
        "name": "getSharedFiles",
        "outputs": [
            {
                "internalType": "uint256[]",
                "name": "",
                "type": "uint256[]"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "address",
                "name": "_user",
                "type": "address"
            }
        ],
        "name": "getUserFiles",
        "outputs": [
            {
                "internalType": "uint256[]",
                "name": "",
                "type": "uint256[]"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            },
            {
                "internalType": "address",
                "name": "_user",
                "type": "address"
            }
        ],
        "name": "hasAccessToFile",
        "outputs": [
            {
                "internalType": "bool",
                "name": "",
                "type": "bool"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            }
        ],
        "name": "isFileExpired",
        "outputs": [
            {
                "internalType": "bool",
                "name": "",
                "type": "bool"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "owner",
        "outputs": [
            {
                "internalType": "address",
                "name": "",
                "type": "address"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            },
            {
                "internalType": "address",
                "name": "_user",
                "type": "address"
            }
        ],
        "name": "revokeAccess",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "_fileId",
                "type": "uint256"
            },
            {
                "internalType": "address",
                "name": "_recipient",
                "type": "address"
            },
            {
                "internalType": "uint256",
                "name": "_accessLevel",
                "type": "uint256"
            }
        ],
        "name": "shareFile",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "totalFiles",
        "outputs": [
            {
                "internalType": "uint256",
                "name": "",
                "type": "uint256"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "bytes32",
                "name": "_fileHash",
                "type": "bytes32"
            },
            {
                "internalType": "uint32",
                "name": "_fileSize",
                "type": "uint32"
            },
            {
                "internalType": "string",
                "name": "_encryptedMetadata",
                "type": "string"
            },
            {
                "internalType": "uint256",
                "name": "_expirationHours",
                "type": "uint256"
            }
        ],
        "name": "uploadFile",
        "outputs": [
            {
                "internalType": "uint256",
                "name": "",
                "type": "uint256"
            }
        ],
        "stateMutability": "nonpayable",
        "type": "function"
    }
];