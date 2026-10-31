import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("secrets", {
    recursive: true,
    mode: 0o700
});

const privateKey = generatePrivateKey();
const bob = privateKeyToAccount(privateKey);

writeFileSync("secrets/bob-ethereum.key", privateKey, {
    flag: "wx",
    mode: 0o600
});

console.log("Bob Ethereum address:", bob.address);