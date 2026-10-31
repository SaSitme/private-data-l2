import { readFileSync } from "node:fs";
import { createWalletClient, http, parseAbi, createPublicClient } from "viem";
import { anvil } from "viem/chains";
import { PackageHash } from "./lib/packageHash.mjs";
import { config } from "./lib/config.mjs";


const contractAddress = config.contractAddress;
const recipient = config.recipientAddress;
const sender = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
const walletClient = createWalletClient({
    account: sender,
    chain: anvil,
    transport: http("http://127.0.0.1:8545")
});

const abi = parseAbi([
    "function registerData(bytes32 _dataHash, address _recipient)"
]);

const doc = readFileSync("data/encrypted-document.json", "utf8");
const obj = JSON.parse(doc);
const hash = PackageHash(obj);





const publicClient = createPublicClient({
    chain: anvil,
    transport: http("http://127.0.0.1:8545")
})

const code = await publicClient.getCode({address:contractAddress});
if (!code || code === "0x" ) {
    throw new Error("netu kontracta")
}



const transactionHash = await walletClient.writeContract ({
    address: contractAddress,
    abi:abi,
    functionName: "registerData",
    args: [hash, recipient]
})
console.log(transactionHash)


const receipt = await publicClient.waitForTransactionReceipt({hash: transactionHash});
if (receipt.status !== "success") {
    throw new Error ("Ошибка 1");
}


console.log("Gas used:", receipt.gasUsed.toString());
console.log("Block number:", receipt.blockNumber.toString());

