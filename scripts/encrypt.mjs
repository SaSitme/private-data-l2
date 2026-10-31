import { randomBytes, createCipheriv } from "node:crypto";
import {
    mkdirSync,
    writeFileSync,
    existsSync
} from "node:fs";

const keyPath = "secrets/document.key";
const documentPath = "data/encrypted-document.json";

if (existsSync(keyPath) || existsSync(documentPath)) {
    throw new Error("Document or encryption key already exists");
}

const document = "Kruto dvigaeshsa paren";

const key = randomBytes(32);
const iv = randomBytes(12);

const cipher = createCipheriv("aes-256-gcm", key, iv);

const encrypted = Buffer.concat([
    cipher.update(document, "utf8"),
    cipher.final()
]);

const encryptedDocument = {
    iv: iv.toString("hex"),
    ciphertext: encrypted.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex")
};

mkdirSync("secrets", {
    recursive: true,
    mode: 0o700
});

mkdirSync("data", {
    recursive: true
});

writeFileSync(keyPath, key, {
    flag: "wx",
    mode: 0o600
});

writeFileSync(
    documentPath,
    JSON.stringify(encryptedDocument, null, 2),
    {
        flag: "wx",
        mode: 0o600
    }
);

console.log("Document encrypted successfully");