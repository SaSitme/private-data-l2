import { keccak256, concatHex } from "viem";

export function hashPair(left, right) {
    const hashData = concatHex([left, right]);
    return keccak256(hashData);
}

export function buildMerkleRoot(hashes){
    if (hashes.length === 0) {
    throw new Error("Empty hashes");
}
    let level = hashes;
    while (level.length > 1) {
    const nextLevel = [];
    for (let i = 0; i < level.length; i += 2) {
        const left = level[i];
        const right = level[i + 1] ?? left;
        nextLevel.push(hashPair(left, right));
    }
    level = nextLevel;
    }
    return level[0];
}