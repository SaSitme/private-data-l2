// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;



contract BatchStorage {

bytes32 public merkleRoot;
bytes32[] public documentHashes;

    function storeRoot(bytes32 root) external {
        merkleRoot = root;
    }


    function storeHashes(bytes32[] calldata hashes) external {
        documentHashes = hashes;
    }
}