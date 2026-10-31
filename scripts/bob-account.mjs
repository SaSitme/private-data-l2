import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { writeFileSync } from "node:fs";

const privateKey = generatePrivateKey();
const bob = privateKeyToAccount(privateKey);

writeFileSync("secrets/bob-ethereum.key", privateKey, {
    flag: "wx",
    mode: 0o600
});

console.log("Bob Ethereum address:", bob.address);