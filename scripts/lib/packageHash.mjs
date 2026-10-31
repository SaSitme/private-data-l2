import { readFileSync } from "node:fs"
import { keccak256 } from "viem";

export function PackageHash(packet) {
    
    const iv = packet.iv;
    const encrypted = packet.ciphertext;
    const authTag = packet.authTag;
    
    
    const hashData = "0x" + iv + authTag + encrypted;
    const hash = keccak256(hashData);
    return hash
}