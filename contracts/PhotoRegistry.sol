// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract PhotoRegistry {
    struct PhotoRecord {
        address creator;
        uint256 timestamp;
        bool exists;
        bool revoked;
    }

    mapping(bytes32 => PhotoRecord) private records;
    uint256 public totalRegistered;

    event PhotoRegistered(
        bytes32 indexed photoHash,
        address indexed creator,
        uint256 timestamp
    );

    event PhotoRevoked(
        bytes32 indexed photoHash,
        address indexed creator,
        uint256 timestamp
    );

    error EmptyPhotoHash();
    error PhotoAlreadyRegistered(bytes32 photoHash);
    error PhotoNotFound(bytes32 photoHash);
    error UnauthorizedRevoker(address caller, address creator);
    error PhotoAlreadyRevoked(bytes32 photoHash);

    // Rejects any previously registered hash, including revoked ones, to preserve audit history.
    function registerPhoto(bytes32 photoHash) external {
        if (photoHash == bytes32(0)) {
            revert EmptyPhotoHash();
        }
        if (records[photoHash].exists) {
            revert PhotoAlreadyRegistered(photoHash);
        }

        records[photoHash] = PhotoRecord({
            creator: msg.sender,
            timestamp: block.timestamp,
            exists: true,
            revoked: false
        });
        totalRegistered += 1;

        emit PhotoRegistered(photoHash, msg.sender, block.timestamp);
    }

    function verifyPhoto(bytes32 photoHash)
        external
        view
        returns (
            bool exists,
            address creator,
            uint256 timestamp,
            bool revoked
        )
    {
        PhotoRecord storage record = records[photoHash];
        return (record.exists, record.creator, record.timestamp, record.revoked);
    }

    // Only the wallet that registered the hash can mark it revoked.
    function revokePhoto(bytes32 photoHash) external {
        PhotoRecord storage record = records[photoHash];
        if (!record.exists) {
            revert PhotoNotFound(photoHash);
        }
        if (record.creator != msg.sender) {
            revert UnauthorizedRevoker(msg.sender, record.creator);
        }
        if (record.revoked) {
            revert PhotoAlreadyRevoked(photoHash);
        }

        record.revoked = true;
        emit PhotoRevoked(photoHash, msg.sender, block.timestamp);
    }
}
