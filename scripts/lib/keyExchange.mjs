
import {
    generateKeyPairSync,
    createPublicKey,
    diffieHellman,
    hkdfSync,
    randomBytes,
    createCipheriv,
    createPrivateKey,
    createDecipheriv
} from "node:crypto";


export function wrapDocumentKey(documentKey, recipientPublicPem) {


    const bobPublicKey = createPublicKey(recipientPublicPem);
    const { publicKey, privateKey } = generateKeyPairSync("x25519");
    const sharedSecret = diffieHellman({
        privateKey,
        publicKey: bobPublicKey
    });

    const salt = randomBytes(32);
    const wrappingKey = hkdfSync(
        "sha256",
        sharedSecret,
        salt,
        "Key-wrap-v1",
        32
    );

     const iv=randomBytes(12);
    const cipher = createCipheriv(
        "aes-256-gcm",
        wrappingKey,
        iv
    );
    const encryptedKey = Buffer.concat([cipher.update(documentKey),cipher.final()]);
    const authTag = cipher.getAuthTag();

    const alicePublicPem = publicKey.export({
        type: "spki",
        format: "pem"
    });
    return {
    encryptedKey: encryptedKey.toString("hex"),
    authTag: authTag.toString("hex"),
    iv: iv.toString("hex"),
    salt: salt.toString("hex"),
    alicePublicKey: alicePublicPem
};
}







export function unwrapDocumentKey(packet, recipientPrivatePem) {
    const bobPrivateKey = createPrivateKey(recipientPrivatePem);
    const alicePublicKey = createPublicKey(packet.alicePublicKey);
    const sharedSecret = diffieHellman({
    privateKey: bobPrivateKey,
    publicKey: alicePublicKey
    });
    const salt = Buffer.from(packet.salt, "hex");
    const wrappingKey = hkdfSync(
        "sha256",
        sharedSecret,
        salt,
        "Key-wrap-v1",
        32
    );
    const iv= Buffer.from(packet.iv, "hex");
    const decipher = createDecipheriv(
        "aes-256-gcm",
        wrappingKey,
        iv
    );
    decipher.setAuthTag(
    Buffer.from(packet.authTag, "hex")
    );
    const encryptedKey = Buffer.from(packet.encryptedKey, "hex");

    const documentKey = Buffer.concat([
        decipher.update(encryptedKey),
        decipher.final()
    ]);

    return documentKey;

}
