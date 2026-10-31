import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const key = randomBytes(32);
const iv = randomBytes(12);
const document = "Kruto dvigaeshsa paren";


//


const cipher = createCipheriv("aes-256-gcm", key, iv);
const encryptedPart =  cipher.update(document, "utf8");
const encryptedFinal = cipher.final();
const encrypted = Buffer.concat([encryptedPart, encryptedFinal]);
const authTag = cipher.getAuthTag();

mkdirSync("secrets", { recursive: true, mode: 0o700 });

writeFileSync("secrets/document.key", key, {
    flag: "wx",
    mode: 0o600
});


console.log("Encrypted:", encrypted.toString("hex"));
console.log("IV:", iv.toString("hex"));
console.log("AuthTag:", authTag.toString("hex"));

//



const encryptedDocument = {
    iv: iv.toString("hex"),
    ciphertext: encrypted.toString("hex"),
    authTag: authTag.toString("hex")
};


writeFileSync(
    "data/encrypted-document.json",
    JSON.stringify(encryptedDocument, null, 2)
);