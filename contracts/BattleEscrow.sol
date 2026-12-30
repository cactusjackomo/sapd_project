// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract BattleEscrow is EIP712 {
    IERC721 public immutable cardNFT;
    address public immutable serverSigner;
    uint256 public constant MATCH_TIMEOUT = 30 minutes;

    struct Match {
        address player1;
        address player2;
        uint256 tokenId1;
        uint256 tokenId2;
        bool isLocked;
        uint256 expiresAt;
    }

    mapping(bytes32 => Match) public matches; // Conserva i dati delle partite attive
    mapping(bytes32 => bool) public usedMatchIds; //Registra gli identificativi utilizzati, anche dopo la conclusione

    bytes32 private constant SETTLE_TYPEHASH =
    keccak256("Settle(bytes32 matchId,address winner,uint256 deadline)"
    );
    bytes32 private constant CREATE_MATCH_TYPEHASH =
    keccak256(
        "CreateMatch(bytes32 matchId,address player1,address player2,uint256 tokenId1,uint256 tokenId2,uint256 deadline)"
    );

    event MatchCreated(bytes32 indexed matchId, address indexed player1, address indexed player2, uint256 tokenId1);
    event MatchJoined(bytes32 indexed matchId, address indexed player2, uint256 tokenId2);
    event MatchCancelled(bytes32 indexed matchId, address indexed player1, uint256 tokenId1);
    event MatchSettled(bytes32 indexed matchId, address indexed winner, uint256 tokenId1, uint256 tokenId2);
    event MatchRefunded(bytes32 indexed matchId, address indexed player1, address indexed player2, uint256 tokenId1, uint256 tokenId2, bool bothDeposited);

    constructor(IERC721 _cardNFT, address _serverSigner) EIP712("BattleEscrow", "1") {

        require(
            address(_cardNFT) != address(0),
            'Invalid NFT contract'
        );

        require(
            address(_cardNFT).code.length > 0,
            'NFT address is not a contract'
        );

        require(
            _serverSigner != address(0),
            'Invalid server signer'
        );

        cardNFT = _cardNFT;
        serverSigner = _serverSigner;
    
    }


    function hashMatch(bytes32 matchId, address player1, address player2, uint256 tokenId1, uint256 tokenId2, uint256 deadline) public view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(
                CREATE_MATCH_TYPEHASH,
                matchId,
                player1,
                player2,
                tokenId1,
                tokenId2,
                deadline
            )
        );
        return _hashTypedDataV4(structHash);
    }



    function createMatch(bytes32 matchId, address player2, uint256 tokenId1, uint256 tokenId2, uint256 deadline, bytes calldata signature) external {
        
        require(matchId != bytes32(0), 'Invalid match ID');
        require(!usedMatchIds[matchId], "Match ID already used");
        require(player2 != address(0) && player2 != msg.sender, "Invalid player2");
        require(tokenId1 != tokenId2, "Same NFT");
        require(block.timestamp <= deadline, 'Authorization expired');
        
        bytes32 digest = hashMatch(matchId, msg.sender, player2, tokenId1, tokenId2, deadline);

        address recovered = ECDSA.recover(digest, signature);

        require(recovered == serverSigner, 'Bad authorization');

        usedMatchIds[matchId] = true;

        matches[matchId] = Match({
            player1: msg.sender,
            player2: player2,
            tokenId1: tokenId1,
            tokenId2: tokenId2,
            isLocked: false,
            expiresAt: block.timestamp + MATCH_TIMEOUT
        });

        cardNFT.transferFrom(msg.sender, address(this), tokenId1);
        emit MatchCreated(matchId, msg.sender, player2, tokenId1);
    }

    function joinMatch(bytes32 matchId, uint256 tokenId2) external {
        Match storage m = matches[matchId];
        require(m.player1 != address(0), "Match not found");
        require(msg.sender == m.player2, "Not player 2");
        require(!m.isLocked, "Already locked");
        require(block.timestamp < m.expiresAt, "Match expired");
        require(tokenId2 == m.tokenId2, "Unexpected NFT");

        m.isLocked = true;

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

    function hashResult(bytes32 matchId, address winner, uint256 deadline) public view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(SETTLE_TYPEHASH, matchId, winner, deadline));
        return _hashTypedDataV4(structHash);
    }

    function settle(bytes32 matchId, address winner, uint256 deadline, bytes memory signature) external {
        Match storage m = matches[matchId];
        require(m.isLocked, "not locked");
        require(block.timestamp < m.expiresAt, "Match expired");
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

    function refundMatch(bytes32 matchId) external {
        Match memory m = matches[matchId];

        require(m.player1 != address(0), "Match not found");
        require(msg.sender == serverSigner || block.timestamp >= m.expiresAt, "Refund not authorized");

        delete matches[matchId];

        cardNFT.transferFrom(
            address(this),
            m.player1,
            m.tokenId1
        );

        if (m.isLocked) {
            cardNFT.transferFrom(
                address(this),
                m.player2,
                m.tokenId2
            );
        }

        emit MatchRefunded(
            matchId,
            m.player1,
            m.player2,
            m.tokenId1,
            m.tokenId2,
            m.isLocked
        );
    }




}