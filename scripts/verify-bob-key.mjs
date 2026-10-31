import { readFileSync, writeFileSync } from "node:fs";
import { verifyMessage } from "viem";
import { publicKeyFingerprint } from "./lib/keyIdentity.mjs";


const expectedBobAddress = "0x5Fe55374eb4B02a3F94C7Cd7E685C10ded64136a";
const identity = JSON.parse(readFileSync("data/bob-key-identity.json", "utf8"));
const validSignature = await verifyMessage({
    address: expectedBobAddress,
    message: identity.message,
    signature: identity.signature
});

const fingerprint = (publicKeyFingerprint(readFileSync("key/public/b-public.pem", "utf8")));

const validFingerprint = fingerprint === identity.fingerprint;

const expectedMessage = `PrivateDataL2: Bob X25519 key: ${fingerprint}`;
const validMessage = identity.message === expectedMessage;

if (validFingerprint && validMessage && validSignature) {
    console.log("Bob identity verified");
} else {
    throw new Error("Bob identity verification failed");
}
