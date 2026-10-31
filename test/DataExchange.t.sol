// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {DataExchange} from "../contracts/DataExchange.sol";

contract DataExchangeTest is Test {
    DataExchange public exchange;

    function setUp() public{
        exchange = new DataExchange();
    }


    function test_RegisterData() public {
        address alice = address(0x123);
        address bob = address(0x456);
        bytes32 documentHash = keccak256(bytes("faili pentagona"));
        vm.prank(alice);
        exchange.registerData(documentHash, bob);
        assertEq(exchange.recordCount(), 1);
        (
        bytes32 savedHash,
        address savedSender,
        address savedRecipient,
        uint256 savedTimestamp
        ) = exchange.records(1);
        assertEq(savedHash, documentHash);
        assertEq(savedSender, alice);
        assertEq(savedRecipient, bob);
    }
}