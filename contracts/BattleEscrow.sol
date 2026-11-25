// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract BattleEscrow is EIP712 {
    IERC721 public cardNFT;
    address public serverSigner;

    struct Match {
        address player1;
        address player2;
        uint256 tokenId1;
        uint256 tokenId2;
        bool isLocked;
    }

    mapping(bytes32 => Match) public matches;

    bytes32 private constant SETTLE_TYPEHASH = keccak256("Settle(bytes32 matchId,address winner,uint256 deadline)");

    constructor(IERC721 _cardNFT, address _serverSigner) EIP712("BattleEscrow", "1") {
        cardNFT = _cardNFT;
        serverSigner = _serverSigner;
    }

    function createMatch(bytes32 matchId, address player2, uint256 tokenId1) external {
        require(matches[matchId].player1 == address(0), "Match exists");
        matches[matchId] = Match(msg.sender, player2, tokenId1, 0, false);
        cardNFT.transferFrom(msg.sender, address(this), tokenId1);
    }

    function joinMatch(bytes32 matchId, uint256 tokenId2) external {
        Match storage m = matches[matchId];
        require(m.player1 != address(0), "Match not found");
        require(msg.sender == m.player2, "Not player 2");
        require(!m.isLocked, "Already locked");

        m.tokenId2 = tokenId2;
        m.isLocked = true;
        cardNFT.transferFrom(msg.sender, address(this), tokenId2);
    }

    function hashResult(bytes32 matchId, address winner, uint256 deadline) public view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(SETTLE_TYPEHASH, matchId, winner, deadline));
        return _hashTypedDataV4(structHash);
    }

    function settle(bytes32 matchId, address winner, uint256 deadline, bytes memory signature) external {
        Match storage m = matches[matchId];
        require(m.isLocked, "not locked");
        require(block.timestamp <= deadline, "expired");
        require(winner == m.player1 || winner == m.player2, "invalid winner");

        bytes32 digest = hashResult(matchId, winner, deadline);
        address recovered = ECDSA.recover(digest, signature);
        require(recovered == serverSigner, "bad signature");

        // Previene il replay
        m.isLocked = false;

        // Trasferisce entrambe le carte al vincitore
        cardNFT.transferFrom(address(this), winner, m.tokenId1);
        cardNFT.transferFrom(address(this), winner, m.tokenId2);
    }
}