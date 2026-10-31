import { readFileSync } from "node:fs";
import { createPublicClient, http, parseAbi } from "viem";
import { anvil } from "viem/chains";

const proof = JSON.parse(
    readFileSync("circuits/build/proof.json", "utf8")
);

const publicSignals = JSON.parse(
    readFileSync("circuits/build/public.json", "utf8")
);
const pA = proof.pi_a.slice(0, 2);
const pB = [
    [proof.pi_b[0][1], proof.pi_b[0][0]],
    [proof.pi_b[1][1], proof.pi_b[1][0]]
];
const pC = proof.pi_c.slice(0, 2);

const publicClient = createPublicClient({
    chain: anvil,
    transport: http("http://127.0.0.1:8545")
});

const result = await publicClient.readContract({
    address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    abi: parseAbi([
        "function verifyProof(uint256[2], uint256[2][2], uint256[2], uint256[1]) view returns (bool)"
    ]),
    functionName: "verifyProof",
    args: [pA, pB, pC, publicSignals]
});

console.log("ZK verified:", result);

