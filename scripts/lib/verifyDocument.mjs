import { readFileSync } from "node:fs";
import { createPublicClient, http, parseAbi, getAddress } from "viem";
import { anvil } from "viem/chains";
import { PackageHash } from "./packageHash.mjs";
import { config } from "./config.mjs";



export async function verifyDocument() {
    const packet = JSON.parse(
    readFileSync("data/encrypted-document.json", "utf8")
    );
    const localHash = PackageHash(packet);

    const expectedSender = config.senderAddress;
    const expectedRecipient = config.recipientAddress;

    const publicClient = createPublicClient({
    chain: anvil,
    transport: http("http://127.0.0.1:8545")
});

const abi = parseAbi([
    "function records(uint256) view returns (bytes32, address, address, uint256)"
]);

const record = await publicClient.readContract({
    address: config.contractAddress,
    abi,
    functionName: "records",
    args: [config.recordId]
});

    const validHash = localHash === record[0];
    const validSender = getAddress(record[1]) === getAddress(expectedSender);
    const validRecipient = getAddress(record[2]) === getAddress(expectedRecipient);

    if (!validHash || !validSender || !validRecipient) {
        throw new Error("Document verification failed");
    }

    console.log("Document ok");
}  