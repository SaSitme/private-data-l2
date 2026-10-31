import { keccak256, toHex } from "viem";
import { buildMerkleRoot } from "./lib/merkleTree.mjs";

const hashes = [
    keccak256(toHex("Document A")),
    keccak256(toHex("Document B")),
    keccak256(toHex("Document C")),
    keccak256(toHex("Document D")),
]


const result = buildMerkleRoot(hashes); 
console.log(result)