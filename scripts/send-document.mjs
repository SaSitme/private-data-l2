import { readFileSync, writeFileSync } from "node:fs";
import { wrapDocumentKey } from "./lib/keyExchange.mjs";
import { verifyBobIdentity } from "./lib/verifyBobIdentity.mjs";

const bobPublicPem = readFileSync(
    "key/public/b-public.pem",
    "utf8"
);


await verifyBobIdentity(bobPublicPem);

const documentKey = readFileSync("secrets/document.key");


const packet = wrapDocumentKey(documentKey, bobPublicPem);


writeFileSync(
    "data/wrapped-key.json",
    JSON.stringify(packet, null, 2),
    {
        flag: "wx",
        mode: 0o600
    }
);

console.log("Document key wrapped successfully");