
pragma solidity ^0.8.20;

interface IBatchVerifier {
    function verifyProof(
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256[5] calldata publicSignals
    ) external view returns (bool);
}

interface IDataExchange {
    function records(uint256 id)
        external
        view
        returns (
            bytes32 dataHash,
            address sender,
            address recipient,
            uint256 timestamp
        );
}

contract ZKBatchRegistry {
    uint256 public constant SNARK_FIELD =
        21888242871839275222246405745257275088548364400416034343698204186575808495617;

    IBatchVerifier public immutable verifier;
    IDataExchange public immutable dataExchange;

    uint256 public batchCount;
    uint256 public latestRoot;

    mapping(uint256 => bool) public registeredRoots;

    event BatchRegistered(
        uint256 indexed batchId,
        uint256 indexed root,
        address indexed submitter,
        uint256[4] recordIds
    );

    constructor(
        address verifierAddress,
        address dataExchangeAddress
    ) {
        require(verifierAddress.code.length > 0, "Invalid verifier");
        require(dataExchangeAddress.code.length > 0, "Invalid DataExchange");

        verifier = IBatchVerifier(verifierAddress);
        dataExchange = IDataExchange(dataExchangeAddress);
    }

    function registerBatch(
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256 root,
        uint256[4] calldata recordIds
    ) external {
        require(root < SNARK_FIELD, "Invalid field root");
        require(!registeredRoots[root], "Root already registered");

        uint256[5] memory publicSignals;
        publicSignals[4] = root;

        address batchSender;
        address batchRecipient;

        for (uint256 i = 0; i < 4; i++) {
            require(recordIds[i] != 0, "Invalid record ID");

            for (uint256 j = 0; j < i; j++) {
                require(
                    recordIds[i] != recordIds[j],
                    "Duplicate record"
                );
            }

            (
                bytes32 dataHash,
                address sender,
                address recipient,
                uint256 timestamp
            ) = dataExchange.records(recordIds[i]);

            require(timestamp != 0, "Record not found");
            require(dataHash != bytes32(0), "Empty document hash");

            if (i == 0) {
                batchSender = sender;
                batchRecipient = recipient;
            } else {
                require(sender == batchSender, "Different senders");
                require(recipient == batchRecipient, "Different recipients");
            }

            publicSignals[i] = uint256(dataHash) % SNARK_FIELD;
        }

        require(
            verifier.verifyProof(a, b, c, publicSignals),
            "Invalid ZK proof"
        );

        batchCount++;
        latestRoot = root;
        registeredRoots[root] = true;

        emit BatchRegistered(
            batchCount,
            root,
            msg.sender,
            recordIds
        );
    }
}
