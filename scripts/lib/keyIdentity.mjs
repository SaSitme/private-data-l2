import { createHash, createPublicKey} from "node:crypto";

export function publicKeyFingerprint(publicKeyPem) {
    const key = createPublicKey(publicKeyPem);

    const der = key.export({
        type: "spki",
        format: "der"
    });

    return createHash("sha256")
        .update(der)
        .digest("hex");
}