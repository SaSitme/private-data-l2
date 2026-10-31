import { readFileSync, writeFileSync } from "node:fs";
import { privateKeyToAccount } from "viem/accounts";
import { publicKeyFingerprint } from "./lib/keyIdentity.mjs";

const bobEthereumKey = readFileSync("secrets/bob-ethereum.key", "utf8").trim();
const bobAccount = privateKeyToAccount(bobEthereumKey);

const PublicKeyPem = readFileSync("key/public/b-public.pem", "utf8");
const fingerprint = publicKeyFingerprint(PublicKeyPem);

const message = `PrivateDataL2: Bob X25519 key: ${fingerprint}`;

const signature = await bobAccount.signMessage({ message });
writeFileSync(
    "data/bob-key-identity.json",
    JSON.stringify({
        address: bobAccount.address,
        fingerprint,
        message,
        signature
    }, null, 2),
    { flag: "wx", mode: 0o600 }
);