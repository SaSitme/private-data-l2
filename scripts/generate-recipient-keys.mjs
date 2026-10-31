import { generateKeyPairSync, } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const { publicKey, privateKey } = generateKeyPairSync("x25519");

mkdirSync("key/public", {recursive: true,mode: 0o700 });
mkdirSync("key/private", {recursive: true, mode: 0o700});





const epublicKey = publicKey.export({
    type: "spki",
    format: "pem"
});
const eprivateKey = privateKey.export({
    type: "pkcs8",
    format: "pem"
})

writeFileSync("key/public/b-public.pem", epublicKey, {
    flag: "wx",
    mode: 0o600
})
writeFileSync("key/private/b-private.pem", eprivateKey, {
    flag: "wx",
    mode: 0o600
})