import { readFileSync } from "node:fs";
import { unwrapDocumentKey } from "./lib/keyExchange.mjs";
import { createDecipheriv } from "node:crypto";
import { verifyDocument } from "./lib/verifyDocument.mjs";

await verifyDocument();
const packet = JSON.parse(readFileSync("data/wrapped-key.json", "utf8"));
const privayeKeyBob = readFileSync("key/private/b-private.pem", "utf8");
const documentKey = unwrapDocumentKey(packet, privayeKeyBob);
console.log("Bob восстановил ключ:", documentKey.length === 32);


const obj = JSON.parse(readFileSync("data/encrypted-document.json", "utf8"));
const iv = Buffer.from(obj.iv, "hex");
const encrypted = Buffer.from(obj.ciphertext, "hex");
const authTag = Buffer.from(obj.authTag, "hex");

const decipher = createDecipheriv("aes-256-gcm", documentKey, iv);
decipher.setAuthTag(authTag);
const document = Buffer.concat([decipher.update(encrypted), decipher.final()]);
console.log(document.toString("utf8"));

