
import { existsSync, readFileSync } from "node:fs";

const deploymentsPath = "data/zk-batch/deployments.json";

const deployments = existsSync(deploymentsPath)
    ? JSON.parse(readFileSync(deploymentsPath, "utf8"))
    : {};

export const config = {
    rpcUrl: "http://127.0.0.1:8545",

    contractAddress:
        deployments.dataExchangeAddress ??
        "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707",

    zkRegistryAddress:
        deployments.registryAddress ?? null,

    verifierAddress:
        deployments.verifierAddress ?? null,

    senderAddress:
        "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",

    recipientAddress:
        "0x5Fe55374eb4B02a3F94C7Cd7E685C10ded64136a",

    recordId: 1n
};
