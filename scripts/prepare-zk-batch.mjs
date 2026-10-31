import { writeFileSync } from "node:fs";
import { keccak256, toHex } from "viem";
import { buildPoseidon } from "circomlibjs";

const poseidon = await buildPoseidon();
const F = poseidon.F;

const documents = [
    "Document A",
    "Document B",
    "Document C",
    "Document D"
];

const fieldPrime =
    21888242871839275222246405745257275088696311157297823662689037894645226208583n;

const leaves = documents.map(doc => {
    const hash = keccak256(toHex(doc));
    return (BigInt(hash) % fieldPrime).toString();
});

const h12 = poseidon([BigInt(leaves[0]), BigInt(leaves[1])]);
const h34 = poseidon([BigInt(leaves[2]), BigInt(leaves[3])]);
const root = poseidon([h12, h34]);

const expectedRoot = F.toString(root);

writeFileSync(
    "circuits/batch-input.json",
    JSON.stringify({ leaves, expectedRoot }, null, 2)
);

console.log("Poseidon Merkle Root:", expectedRoot);
console.log("Batch prepared:", leaves.length, "documents");