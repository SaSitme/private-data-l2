import { readFileSync } from "node:fs";
import { verifyMessage, getAddress } from "viem";
import { publicKeyFingerprint } from "./keyIdentity.mjs";
import { config } from "./config.mjs";

export async function verifyBobIdentity(bobPublicPem) {
    const identity = JSON.parse(
        readFileSync("data/bob-key-identity.json", "utf8")
    );

    const expectedAddress = getAddress(config.recipientAddress);
    const fingerprint = publicKeyFingerprint(bobPublicPem);

    const expectedMessage =
        `PrivateDataL2: Bob X25519 key: ${fingerprint}`;

    const validFingerprint =
        fingerprint === identity.fingerprint;

    const validMessage =
        identity.message === expectedMessage;

    const validAddress =
        getAddress(identity.address) === expectedAddress;

    const validSignature = await verifyMessage({
        address: expectedAddress,
        message: expectedMessage,
        signature: identity.signature
    });

    if (
        !validFingerprint ||
        !validMessage ||
        !validAddress ||
        !validSignature
    ) {
        throw new Error("Bob identity verification failed");
    }

    console.log("Bob identity verified");
    return true;
}