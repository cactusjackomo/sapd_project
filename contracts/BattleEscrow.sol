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

    // Un matchId vale una volta sola, anche dopo annullamento o settlement
    mapping(bytes32 => bool) public usedMatchIds;

    // Dopo questo istante un match bloccato e non liquidato si puo' rimborsare
    mapping(bytes32 => uint256) public refundTime;
    uint256 public constant REFUND_DELAY = 2 hours;

    bytes32 private constant SETTLE_TYPEHASH =
    keccak256("Settle(bytes32 matchId,address winner,uint256 deadline)");

    event MatchCreated(bytes32 indexed matchId, address indexed player1, address indexed player2, uint256 tokenId1);
    event MatchJoined(bytes32 indexed matchId, address indexed player2, uint256 tokenId2);
    event MatchCancelled(bytes32 indexed matchId, address indexed player1, uint256 tokenId1);
    event MatchSettled(bytes32 indexed matchId, address indexed winner, uint256 tokenId1, uint256 tokenId2);

    event MatchRefunded(bytes32 indexed matchId, address indexed player1, address indexed player2);

    constructor(IERC721 _cardNFT, address _serverSigner) EIP712("BattleEscrow", "1") {
        cardNFT = _cardNFT;
        serverSigner = _serverSigner;
    }

    function createMatch(bytes32 matchId, address player2, uint256 tokenId1) external {
        require(!usedMatchIds[matchId], "Match id already used");
        require(player2 != address(0) && player2 != msg.sender, "Invalid player2");

        usedMatchIds[matchId] = true;
        matches[matchId] = Match({
            player1: msg.sender,
            player2: player2,
            tokenId1: tokenId1,
            tokenId2: 0,
            isLocked: false
        });

        cardNFT.transferFrom(msg.sender, address(this), tokenId1);
        emit MatchCreated(matchId, msg.sender, player2, tokenId1);
    }

    function joinMatch(bytes32 matchId, uint256 tokenId2) external {
        Match storage m = matches[matchId];
        require(m.player1 != address(0), "Match not found");
        require(msg.sender == m.player2, "Not player 2");
        require(!m.isLocked, "Already locked");

        m.tokenId2 = tokenId2;
        m.isLocked = true;
        refundTime[matchId] = block.timestamp + REFUND_DELAY;
        cardNFT.transferFrom(msg.sender, address(this), tokenId2);
        emit MatchJoined(matchId, msg.sender, tokenId2);
    }

    function cancelMatch(bytes32 matchId) external {
        Match storage m = matches[matchId];
        require(m.player1 != address(0), "Match not found");
        require(msg.sender == m.player1, "Not player 1");
        require(!m.isLocked, "Already locked");

        uint256 tokenId1 = m.tokenId1;
        delete matches[matchId];

        cardNFT.transferFrom(address(this), msg.sender, tokenId1);
        emit MatchCancelled(matchId, msg.sender, tokenId1);
    }

    // Rimborso a tempo: ognuno riprende la propria carta
    function refundMatch(bytes32 matchId) external {
        Match memory m = matches[matchId];
        require(m.isLocked, "not locked");
        require(msg.sender == m.player1 || msg.sender == m.player2, "not a player");
        require(block.timestamp >= refundTime[matchId], "too early");

        delete matches[matchId];

        cardNFT.transferFrom(address(this), m.player1, m.tokenId1);
        cardNFT.transferFrom(address(this), m.player2, m.tokenId2);

        emit MatchRefunded(matchId, m.player1, m.player2);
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

        uint256 tokenId1 = m.tokenId1;
        uint256 tokenId2 = m.tokenId2;

        // Previene il replay e chiude il match
        m.isLocked = false;
        delete matches[matchId];

        // Trasferisce entrambe le carte al vincitore
        cardNFT.transferFrom(address(this), winner, tokenId1);
        cardNFT.transferFrom(address(this), winner, tokenId2);

        emit MatchSettled(matchId, winner, tokenId1, tokenId2);
    }
}