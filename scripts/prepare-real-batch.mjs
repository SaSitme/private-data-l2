
import {
    readFileSync,
    writeFileSync,
    mkdirSync
} from "node:fs";
import { createCipheriv, randomBytes } from "node:crypto";
import { buildPoseidon } from "circomlibjs";
import { PackageHash } from "./lib/packageHash.mjs";

const fieldPrime =
    21888242871839275222246405745257275088548364400416034343698204186575808495617n;

const directory = "data/zk-batch";
mkdirSync(directory, { recursive: true });

const documentKey = readFileSync("secrets/document.key");

if (documentKey.length !== 32) {
    throw new Error("AES-256 requires a 32-byte key");
}


const original = JSON.parse(
    readFileSync("data/encrypted-document.json", "utf8")
);

const packets = [
    {
        path: "data/encrypted-document.json",
        packet: original
    }
];


for (const name of ["B", "C", "D"]) {
    const iv = randomBytes(12);

    const cipher = createCipheriv(
        "aes-256-gcm",
        documentKey,
        iv
    );

    const plaintext = Buffer.from(
        `PrivateDataL2 encrypted sample ${name}`,
        "utf8"
    );

    const ciphertext = Buffer.concat([
        cipher.update(plaintext),
        cipher.final()
    ]);

    const packet = {
        iv: iv.toString("hex"),
        authTag: cipher.getAuthTag().toString("hex"),
        ciphertext: ciphertext.toString("hex")
    };

    const path = `${directory}/document-${name}.json`;

    writeFileSync(
        path,
        JSON.stringify(packet, null, 2),
        { flag: "wx", mode: 0o600 }
    );

    packets.push({ path, packet });
}


const hashes = packets.map(({ packet }) =>
    PackageHash(packet)
);


const leaves = hashes.map(hash =>
    (BigInt(hash) % fieldPrime).toString()
);

const poseidon = await buildPoseidon();
const F = poseidon.F;

const left = poseidon([
    BigInt(leaves[0]),
    BigInt(leaves[1])
]);

const right = poseidon([
    BigInt(leaves[2]),
    BigInt(leaves[3])
]);

const root = F.toString(poseidon([left, right]));


writeFileSync(
    "circuits/batch-input-real.json",
    JSON.stringify({
        leaves,
        expectedRoot: root
    }, null, 2),
    { flag: "wx" }
);


writeFileSync(
    `${directory}/manifest.json`,
    JSON.stringify({
        documents: packets.map((item, i) => ({
            path: item.path,
            packageHash: hashes[i],
            leaf: leaves[i]
        })),
        poseidonRoot: root
    }, null, 2),
    { flag: "wx" }
);

console.log("Encrypted documents:", packets.length);
console.log("Poseidon Merkle Root:", root);
console.log("Real encrypted batch prepared");
