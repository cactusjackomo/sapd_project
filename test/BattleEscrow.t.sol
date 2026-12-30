// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/src/Test.sol";
import {CardNFT} from "../contracts/CardNFT.sol";
import {BattleEscrow} from "../contracts/BattleEscrow.sol";

contract BattleEscrowTest is Test {
    CardNFT card;
    BattleEscrow escrow;
    uint256 signerPk = 0xA11CE;
    address signer;
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    bytes32 constant ID = keccak256("match-1");

    function setUp() public {
        signer = vm.addr(signerPk);
        card = new CardNFT();
        escrow = new BattleEscrow(card, signer);
        card.mint(alice, "ipfs://bafybeiemv5bzbnrectno4gz7ftb2qxjkjo5nly4ttj2jxubqvnn3kzf3pm/--angelo.json");
        card.mint(bob, "ipfs://bafybeiemv5bzbnrectno4gz7ftb2qxjkjo5nly4ttj2jxubqvnn3kzf3pm/--valentina.json");
        vm.prank(alice); card.approve(address(escrow), 1);
        vm.prank(bob);   card.approve(address(escrow), 2);
        vm.prank(alice); escrow.createMatch(ID, bob, 1);
        vm.prank(bob);   escrow.joinMatch(ID, 2);
    }

    function _sign(uint256 pk, address winner, uint256 dl) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, escrow.hashResult(ID, winner, dl));
        return abi.encodePacked(r, s, v);
    }

    function test_winnerGetsBothCards() public {
        uint256 dl = block.timestamp + 1 hours;
        escrow.settle(ID, alice, dl, _sign(signerPk, alice, dl));
        assertEq(card.ownerOf(1), alice);
        assertEq(card.ownerOf(2), alice);
    }

    function test_replayReverts() public {
        uint256 dl = block.timestamp + 1 hours;
        bytes memory sig = _sign(signerPk, alice, dl);
        escrow.settle(ID, alice, dl, sig);
        vm.expectRevert("not locked");
        escrow.settle(ID, alice, dl, sig);
    }

    function test_wrongSignerReverts() public {
        uint256 dl = block.timestamp + 1 hours;

        // 1. Genera la firma con la chiave sbagliata PRIMA di expectRevert
        bytes memory badSig = _sign(0xBAD, alice, dl);

        // 2. Ora aspettati il revert e chiama settle
        vm.expectRevert("bad signature");
        escrow.settle(ID, alice, dl, badSig);
    }

    function test_invalidWinnerReverts() public {
        uint256 dl = block.timestamp + 1 hours;
        address stranger = makeAddr("stranger");
        bytes memory sig = _sign(signerPk, stranger, dl);
        vm.expectRevert("invalid winner");
        escrow.settle(ID, stranger, dl, sig);
    }

    function test_refundTooEarlyReverts() public {
        vm.prank(alice);
        vm.expectRevert("too early");
        escrow.refundMatch(ID);
    }

    function test_refundReturnsEachCard() public {
        vm.warp(block.timestamp + escrow.REFUND_DELAY());
        vm.prank(bob);
        escrow.refundMatch(ID);
        assertEq(card.ownerOf(1), alice);
        assertEq(card.ownerOf(2), bob);
    }

    function test_strangerCannotRefund() public {
        vm.warp(block.timestamp + escrow.REFUND_DELAY());
        vm.prank(makeAddr("stranger"));
        vm.expectRevert("not a player");
        escrow.refundMatch(ID);
    }

    function test_settledIdCannotBeReused() public {
        uint256 dl = block.timestamp + 1 hours;
        escrow.settle(ID, alice, dl, _sign(signerPk, alice, dl));
        vm.startPrank(alice);
        card.approve(address(escrow), 1);
        vm.expectRevert("Match id already used");
        escrow.createMatch(ID, bob, 1);
        vm.stopPrank();
    }

    function test_cancelledIdCannotBeReused() public {
        bytes32 other = keccak256("match-2");
        card.mint(alice, "ipfs://x");
        vm.startPrank(alice);
        card.approve(address(escrow), 3);
        escrow.createMatch(other, bob, 3);
        escrow.cancelMatch(other);
        card.approve(address(escrow), 3);
        vm.expectRevert("Match id already used");
        escrow.createMatch(other, bob, 3);
        vm.stopPrank();
    }
}
