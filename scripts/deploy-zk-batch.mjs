
import {
    readFileSync,
    writeFileSync,
    existsSync
} from "node:fs";
import {
    createPublicClient,
    createWalletClient,
    http,
    getAddress,
    isAddress
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { foundry } from "viem/chains";
import { config } from "./lib/config.mjs";
import { PackageHash } from "./lib/packageHash.mjs";

const readJson = path =>
    JSON.parse(readFileSync(path, "utf8"));

const FIELD =
    21888242871839275222246405745257275088548364400416034343698204186575808495617n;

const stateFile = "data/zk-batch/deployments.json";

const privateKey = process.env.ANVIL_PRIVATE_KEY;

if (!privateKey) {
    throw new Error("ANVIL_PRIVATE_KEY is missing");
}

const account = privateKeyToAccount(privateKey);

if (getAddress(account.address) !== getAddress(config.senderAddress)) {
    throw new Error("Use Alice's configured Anvil account");
}

const client = createPublicClient({
    chain: foundry,
    transport: http(config.rpcUrl)
});

const wallet = createWalletClient({
    account,
    chain: foundry,
    transport: http(config.rpcUrl)
});

if (await client.getChainId() !== foundry.id) {
    throw new Error("Expected local Anvil chain 31337");
}

const dataArtifact = readJson(
    "out/DataExchange.sol/DataExchange.json"
);

const verifierArtifact = readJson(
    "out/BatchVerifier.sol/Groth16Verifier.json"
);

const registryArtifact = readJson(
    "out/ZKBatchRegistry.sol/ZKBatchRegistry.json"
);

const proof = readJson("circuits/build/batch-proof-bound.json");
const signals = readJson("circuits/build/batch-public-bound.json");
const input = readJson("circuits/batch-input-real.json");
const manifest = readJson("data/zk-batch/manifest.json");

if (
    signals.length !== 5 ||
    input.leaves.length !== 4 ||
    manifest.documents.length !== 4
) {
    throw new Error("Invalid batch structure");
}

const publicSignals = signals.map(BigInt);
const root = publicSignals[4];

if (root !== BigInt(input.expectedRoot)) {
    throw new Error("Root mismatch");
}

for (let i = 0; i < 4; i++) {
    if (publicSignals[i] !== BigInt(input.leaves[i])) {
        throw new Error(`Public leaf ${i + 1} mismatch`);
    }
}

const hashes = [];

for (let i = 0; i < 4; i++) {
    const doc = manifest.documents[i];
    const packet = readJson(doc.path);
    const hash = PackageHash(packet);
    const leaf = BigInt(hash) % FIELD;

    if (hash.toLowerCase() !== doc.packageHash.toLowerCase()) {
        throw new Error(`Document ${i + 1}: hash mismatch`);
    }

    if (leaf !== publicSignals[i]) {
        throw new Error(`Document ${i + 1}: ZK leaf mismatch`);
    }

    hashes.push(hash);
}

const a = [
    BigInt(proof.pi_a[0]),
    BigInt(proof.pi_a[1])
];

const b = [
    [BigInt(proof.pi_b[0][1]), BigInt(proof.pi_b[0][0])],
    [BigInt(proof.pi_b[1][1]), BigInt(proof.pi_b[1][0])]
];

const c = [
    BigInt(proof.pi_c[0]),
    BigInt(proof.pi_c[1])
];

const state = existsSync(stateFile)
    ? readJson(stateFile)
    : {};

function saveState() {
    writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

async function contractExists(address) {
    if (!address || !isAddress(address)) {
        return false;
    }

    const code = await client.getBytecode({ address });
    return Boolean(code && code !== "0x");
}

async function deploy(artifact, args = []) {
    const hash = await wallet.deployContract({
        abi: artifact.abi,
        bytecode: artifact.bytecode.object,
        args
    });

    const receipt = await client.waitForTransactionReceipt({
        hash
    });

    if (receipt.status !== "success" || !receipt.contractAddress) {
        throw new Error("Deployment failed");
    }

    return receipt.contractAddress;
}

async function usableDataExchange(address) {
    if (!(await contractExists(address))) {
        return false;
    }

    try {
        await client.readContract({
            address,
            abi: dataArtifact.abi,
            functionName: "recordCount"
        });

        return true;
    } catch {
        return false;
    }
}

let dataAddress = state.dataExchangeAddress;

if (!(await usableDataExchange(dataAddress))) {
    dataAddress = config.contractAddress;
}

if (!(await usableDataExchange(dataAddress))) {
    dataAddress = await deploy(dataArtifact);
}

state.dataExchangeAddress = dataAddress;
saveState();

console.log("DataExchange:", dataAddress);

async function findRecord(hash) {
    const count = await client.readContract({
        address: dataAddress,
        abi: dataArtifact.abi,
        functionName: "recordCount"
    });

    for (let id = 1n; id <= count; id++) {
        const record = await client.readContract({
            address: dataAddress,
            abi: dataArtifact.abi,
            functionName: "records",
            args: [id]
        });

        if (record[0].toLowerCase() === hash.toLowerCase()) {
            if (
                getAddress(record[1]) !== getAddress(account.address) ||
                getAddress(record[2]) !== getAddress(config.recipientAddress)
            ) {
                throw new Error("Registered document owner mismatch");
            }

            return id;
        }
    }

    return null;
}

const recordIds = [];

for (const hash of hashes) {
    let id = await findRecord(hash);

    if (id === null) {
        const alreadyRegistered = await client.readContract({
            address: dataAddress,
            abi: dataArtifact.abi,
            functionName: "registeredHashes",
            args: [hash]
        });

        if (alreadyRegistered) {
            throw new Error("Hash registered but record not found");
        }

        const tx = await wallet.writeContract({
            address: dataAddress,
            abi: dataArtifact.abi,
            functionName: "registerData",
            args: [hash, config.recipientAddress]
        });

        const receipt = await client.waitForTransactionReceipt({
            hash: tx
        });

        if (receipt.status !== "success") {
            throw new Error("Document registration failed");
        }

        id = await findRecord(hash);

        if (id === null) {
            throw new Error("New document record not found");
        }
    }

    recordIds.push(id);
    console.log("Document registered, ID:", id.toString());
}

async function usableVerifier(address) {
    if (!(await contractExists(address))) {
        return false;
    }

    try {
        return await client.readContract({
            address,
            abi: verifierArtifact.abi,
            functionName: "verifyProof",
            args: [a, b, c, publicSignals]
        });
    } catch {
        return false;
    }
}

let verifierAddress = state.verifierAddress;

if (!(await usableVerifier(verifierAddress))) {
    verifierAddress = await deploy(verifierArtifact);
    state.verifierAddress = verifierAddress;
    saveState();
}

console.log("BatchVerifier:", verifierAddress);

async function registryMatches(address) {
    if (!(await contractExists(address))) {
        return false;
    }

    try {
        const linkedVerifier = await client.readContract({
            address,
            abi: registryArtifact.abi,
            functionName: "verifier"
        });

        const linkedData = await client.readContract({
            address,
            abi: registryArtifact.abi,
            functionName: "dataExchange"
        });

        return (
            getAddress(linkedVerifier) === getAddress(verifierAddress) &&
            getAddress(linkedData) === getAddress(dataAddress)
        );
    } catch {
        return false;
    }
}

let registryAddress = state.registryAddress;

if (!(await registryMatches(registryAddress))) {
    registryAddress = await deploy(registryArtifact, [
        verifierAddress,
        dataAddress
    ]);

    state.registryAddress = registryAddress;
    saveState();
}

console.log("ZKBatchRegistry:", registryAddress);

const validProof = await usableVerifier(verifierAddress);

if (!validProof) {
    throw new Error("On-chain Groth16 verification failed");
}

const wrongRoot = root + 1n < FIELD
    ? root + 1n
    : root - 1n;

let rejected = false;

try {
    await client.simulateContract({
        address: registryAddress,
        abi: registryArtifact.abi,
        functionName: "registerBatch",
        args: [a, b, c, wrongRoot, recordIds],
        account
    });
} catch {
    rejected = true;
}

if (!rejected) {
    throw new Error("SECURITY FAILURE: wrong root accepted");
}

console.log("Invalid root rejected:", rejected);

const alreadyRegistered = await client.readContract({
    address: registryAddress,
    abi: registryArtifact.abi,
    functionName: "registeredRoots",
    args: [root]
});

if (!alreadyRegistered) {
    const tx = await wallet.writeContract({
        address: registryAddress,
        abi: registryArtifact.abi,
        functionName: "registerBatch",
        args: [a, b, c, root, recordIds]
    });

    const receipt = await client.waitForTransactionReceipt({
        hash: tx
    });

    if (receipt.status !== "success") {
        throw new Error("ZK batch registration failed");
    }

    console.log("Transaction:", tx);
    console.log("Gas used:", receipt.gasUsed.toString());
} else {
    console.log("Batch already registered; skipping");
}

const registered = await client.readContract({
    address: registryAddress,
    abi: registryArtifact.abi,
    functionName: "registeredRoots",
    args: [root]
});

if (!registered) {
    throw new Error("Final registration verification failed");
}

console.log("ZK proof accepted:", validProof);
console.log("Merkle Root:", root.toString());
console.log("Record IDs:", recordIds.map(String).join(", "));
console.log("FINAL ZK BATCH VERIFIED");
