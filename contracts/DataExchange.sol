// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;


contract DataExchange {


    struct DataRecord {
        bytes32 dataHash;
        address sender;
        address recipient;
        uint256 timestamp;
    }

    mapping(uint256 => DataRecord) public records;
    mapping(bytes32 => bool) public registeredHashes;
    uint256 public recordCount;

    event DataRegistred(
            uint256 indexed recordId,
            address indexed sender,
            address indexed recipient,
            bytes32 dataHash
        );

    function registerData(bytes32 _dataHash, address _recipient) external {
        require(_recipient != address(0), "Null Address");
        require(_dataHash != bytes32(0), "Null Hash");
        require(!registeredHashes[_dataHash], "Hash already registered");
        registeredHashes[_dataHash] = true;
        recordCount +=1;

        records[recordCount] = DataRecord({
            dataHash: _dataHash,
            sender: msg.sender,
            recipient: _recipient,
            timestamp: block.timestamp
        });
    emit DataRegistred(recordCount, msg.sender, _recipient, _dataHash);
    }
}