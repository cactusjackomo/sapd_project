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
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory authorization = _signMatch(
            signerPk,
            ID,
            alice,
            bob,
            1,
            2,
            deadline
        );

        vm.prank(alice);
        escrow.createMatch(
            ID,
            bob,
            1,
            2,
            deadline,
            authorization
        );

        vm.prank(bob);
        escrow.joinMatch(ID, 2);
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


    function test_matchIdCannotBeReused() public {
    uint256 dl = block.timestamp + 1 hours;

    escrow.settle(
        ID,
        alice,
        dl,
        _sign(signerPk, alice, dl)
    );

    vm.prank(alice);
    card.approve(address(escrow), 1);

    bytes memory authorization = _signMatch(
        signerPk,
        ID,
        alice,
        bob,
        1,
        2,
        dl
    );

    vm.expectRevert("Match ID already used");

    vm.prank(alice);
    escrow.createMatch(
        ID,
        bob,
        1,
        2,
        dl,
        authorization
    );
}

function _signMatch(
    uint256 pk,
    bytes32 matchId,
    address player1,
    address player2,
    uint256 tokenId1,
    uint256 tokenId2,
    uint256 deadline
) internal view returns (bytes memory) {

    bytes32 digest = escrow.hashMatch(
        matchId,
        player1,
        player2,
        tokenId1,
        tokenId2,
        deadline
    );

    (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);

    return abi.encodePacked(r, s, v);
}

function test_wrongMatchSignerReverts() public {

    bytes32 newId = keccak256("match-2");

    uint256 dl = block.timestamp + 1 hours;

    bytes memory badSignature = _signMatch(
        0xBAD,
        newId,
        alice,
        bob,
        1,
        2,
        dl
    );

    vm.expectRevert("Bad authorization");

    vm.prank(alice);
    escrow.createMatch(
        newId,
        bob,
        1,
        2,
        dl,
        badSignature
    );
}

function test_expiredAuthorizationReverts() public {

    bytes32 newId = keccak256("match-3");

    uint256 dl = block.timestamp + 1 hours;

    bytes memory authorization = _signMatch(
        signerPk,
        newId,
        alice,
        bob,
        1,
        2,
        dl
    );

    vm.warp(dl + 1);

    vm.expectRevert("Authorization expired");

    vm.prank(alice);
    escrow.createMatch(
        newId,
        bob,
        1,
        2,
        dl,
        authorization
    );
}

function test_serverCanRefundBothCards() public {

    vm.prank(signer);
    escrow.refundMatch(ID);

    assertEq(card.ownerOf(1), alice);
    assertEq(card.ownerOf(2), bob);
}

function test_unauthorizedRefundReverts() public {

    vm.expectRevert("Refund not authorized");

    vm.prank(alice);
    escrow.refundMatch(ID);
}

function test_expiredMatchCanBeRefunded() public {

    vm.warp(
        block.timestamp + escrow.MATCH_TIMEOUT() + 1
    );

    vm.prank(alice);
    escrow.refundMatch(ID);

    assertEq(card.ownerOf(1), alice);
    assertEq(card.ownerOf(2), bob);
}

function test_expiredMatchCannotBeSettled() public {

    vm.warp(
        block.timestamp + escrow.MATCH_TIMEOUT() + 1
    );

    uint256 dl = block.timestamp + 1 hours;

    bytes memory signature = _sign(
        signerPk,
        alice,
        dl
    );

    vm.expectRevert("Match expired");

    escrow.settle(
        ID,
        alice,
        dl,
        signature
    );
}

function _createPartialMatch() internal returns (bytes32) {

    bytes32 newId = keccak256("partial-match");

    card.mint(alice, "ipfs://test-card-3");
    card.mint(bob, "ipfs://test-card-4");

    uint256 dl = block.timestamp + 1 hours;

    bytes memory authorization = _signMatch(
        signerPk,
        newId,
        alice,
        bob,
        3,
        4,
        dl
    );

    vm.prank(alice);
    card.approve(address(escrow), 3);

    vm.prank(alice);
    escrow.createMatch(
        newId,
        bob,
        3,
        4,
        dl,
        authorization
    );

    return newId;
}

function test_partialMatchCanBeRefunded() public {

    bytes32 newId = _createPartialMatch();

    assertEq(card.ownerOf(3), address(escrow));
    assertEq(card.ownerOf(4), bob);

    vm.prank(signer);
    escrow.refundMatch(newId);

    assertEq(card.ownerOf(3), alice);
    assertEq(card.ownerOf(4), bob);
}

function test_expiredMatchCannotBeJoined() public {

    bytes32 newId = _createPartialMatch();

    vm.prank(bob);
    card.approve(address(escrow), 4);

    vm.warp(
        block.timestamp + escrow.MATCH_TIMEOUT() + 1
    );

    vm.expectRevert("Match expired");

    vm.prank(bob);
    escrow.joinMatch(newId, 4);
}

function test_unexpectedNFTReverts() public {

    bytes32 newId = _createPartialMatch();

    card.mint(bob, "ipfs://test-card-5");

    vm.prank(bob);
    card.approve(address(escrow), 5);

    vm.expectRevert("Unexpected NFT");

    vm.prank(bob);
    escrow.joinMatch(newId, 5);
}

function test_player1CanCancelPartialMatch() public {

    bytes32 newId = _createPartialMatch();

    vm.prank(alice);
    escrow.cancelMatch(newId);

    assertEq(card.ownerOf(3), alice);
    assertEq(card.ownerOf(4), bob);
}

}