import { randomUUID, randomInt } from 'node:crypto';

import BattleCard from './BattleCard.js';
import { BattleState } from './BattleState.js';
import { BattleConfig, BattleFinishReasons, BattleCancelReasons } from '../constants/BattleConstants.js';

function normalizeTokenId(tokenId) {
    if (tokenId === undefined || tokenId === null) return null;
    const normalized = String(tokenId).trim();
    if (normalized === '' || normalized === 'undefined' || normalized === 'null') {
        return null;
    }
    return normalized;
}

export default class Battle {

    constructor(player1, player2) {

        if (player1?.userId == null || player2?.userId == null) {
            throw new Error('Identificativo del giocatore mancante');
        }

        if (String(player1.userId) === String(player2.userId)) {
            throw new Error(
                'Un giocatore non può sfidare se stesso'
            );
        }

        this.id = randomUUID();
        this.state = BattleState.WAITING_FOR_DEPOSITS;
        this.players = [
            this.createPlayer(player1, 'HEADS'),
            this.createPlayer(player2, 'TAILS')
        ];
        this.currentPlayerId = null;
        this.turnNumber = 0;
        this.winnerId = null;
        this.loserId = null;
        this.finishReason = null;
        this.cancelReason = null;
        this.createdAt = new Date();
        this.finishedAt = null;
        this.firstPlayerId = null;
        this.coinResult = null;
        this.coinTossStartedAt = null;
        this.settledAt = null;
        this.refundedAt = null;
    }

    createPlayer(player, coinSide = 'HEADS') {

        return {
            userId: String(player.userId),
            username: player.username,
            coinSide,

            walletAddress: player.walletAddress,
            tokenId: normalizeTokenId(player.tokenId ?? player.card?.tokenId ?? player.card?.nftTokenId),

            card: new BattleCard(player.card),
            deposited: false,
            refunded: false,
            consecutiveTimeouts: 0,

            connected: true,
            disconnectedAt: null,

            remainingReconnectionTime: BattleConfig.TOTAL_RECONNECTION_TIME_MS,
            reconnectionExpired: false
        };
    }

    getPlayer(userId) {

        const player = this.players.find(
            player => player.userId === String(userId)
        );

        if (!player) {
            throw new Error(
                'Giocatore non presente nella battaglia'
            );
        }

        return player;
    }

    getOpponent(userId) {

        const player = this.getPlayer(userId);

        return this.players.find(
            opponent => opponent.userId !== player.userId
        );
    }

    getCurrentPlayer() {

        if (this.currentPlayerId === null) {
            return null;
        }

        return this.getPlayer(this.currentPlayerId);
    }

    //WAITING_FOR_DEPOSITS STATE
    areBothDeposited() {

        return this.players.every(
            player => player.deposited === true
        );
    }

    confirmDeposit(userId) {

        const player = this.getPlayer(userId);

        if (player.deposited) {
            return;
        }

        if (this.state !== BattleState.WAITING_FOR_DEPOSITS) {
            throw new Error(
                'La battaglia non è in attesa dei depositi'
            );
        }

        player.deposited = true;

        if (this.areBothDeposited()) {
            this.state = BattleState.COIN_TOSS;
            this.coinTossStartedAt = Date.now();
        }
    }

    cancel(reason = BattleCancelReasons.DEPOSIT_CANCELLED) {

        if (!Object.values(BattleCancelReasons).includes(reason)) {
            throw new Error('Motivo di annullamento non valido');
        }

        if (reason === BattleCancelReasons.DEPOSIT_CANCELLED) {
            if (this.state !== BattleState.WAITING_FOR_DEPOSITS) {
                throw new Error('La battaglia non può essere annullata');
            }
        }

        if (reason === BattleCancelReasons.DOUBLE_DISCONNECTION) {
            if (this.state !== BattleState.PAUSED) {
                throw new Error('La battaglia non può essere annullata');
            }

            const bothExpired = this.players.every(
                player =>
                    !player.connected && player.reconnectionExpired
            );

            if (!bothExpired) {
                throw new Error('Non sono scadute entrambe le riconnessioni');
            }
        }

        this.state = BattleState.CANCELLED;
        this.cancelReason = reason;
        this.currentPlayerId = null;
        this.winnerId = null;
        this.loserId = null;
        this.finishReason = null;
        this.finishedAt = new Date();

        return this.getCancellationResult();
    }

    //COIN_TOSS state
    tossCoin() {

        if (this.state !== BattleState.COIN_TOSS) {
            throw new Error(
                'Il lancio della moneta non è consentito'
            );
        }

        if (!this.areBothDeposited()) {
            throw new Error(
                'Entrambi i giocatori devono depositare il proprio NFT'
            );
        }

        const randomIndex = randomInt(0, 2);
        const firstPlayer = this.players[randomIndex];

        this.coinResult = firstPlayer.coinSide === 'TAILS' ? 'TAILS' : 'HEADS';
        if (this.coinTossStartedAt == null) {
            this.coinTossStartedAt = Date.now();
        }
        this.firstPlayerId = firstPlayer.userId;
        this.currentPlayerId = firstPlayer.userId;

        this.turnNumber = 1;
        this.state = BattleState.IN_PROGRESS;

        return {
            coinResult: this.coinResult,
            coinTossStartedAt: this.coinTossStartedAt,
            firstPlayerId: firstPlayer.userId,
            username: firstPlayer.username,
            turnNumber: this.turnNumber
        };
    }

    //IN_PROGRESS state
    isPlayerTurn(userId) {

        return this.state === BattleState.IN_PROGRESS && this.currentPlayerId === String(userId);
    }

    nextTurn() {

        if (this.state !== BattleState.IN_PROGRESS) {
            throw new Error('La battaglia non è in corso');
        }

        const currentPlayer = this.getCurrentPlayer();

        if (!currentPlayer) {
            throw new Error('Nessun giocatore di turno');
        }

        const opponent = this.getOpponent(
            currentPlayer.userId
        );

        if (
            currentPlayer.card.isDefeated() ||
            opponent.card.isDefeated()
        ) {
            throw new Error('Il combattimento è terminato');
        }

        if (currentPlayer.card.commonMoveBlockedTurns > 0) {

            currentPlayer.card.commonMoveBlockedTurns--;
        }

        this.currentPlayerId = opponent.userId;

        this.turnNumber++;

        return {
            currentPlayerId: this.currentPlayerId,
            username: opponent.username,
            turnNumber: this.turnNumber
        };
    }

    finish(winnerId, reason) {
        if (
            this.state !== BattleState.IN_PROGRESS &&
            this.state !== BattleState.PAUSED
        ) {
            throw new Error('La battaglia non può essere conclusa');
        }

        if (!Object.values(BattleFinishReasons).includes(reason)) {
            throw new Error(
                'Motivo di conclusione non valido'
            );
        }

        const winner = this.getPlayer(winnerId);
        const loser = this.getOpponent(winnerId);

        if (reason == BattleFinishReasons.KNOCKOUT) {
            if (!loser.card.isDefeated() || winner.card.isDefeated()) {
                throw new Error('Risultato del knockout non valido');
            }
        }

        this.winnerId = winner.userId;
        this.loserId = loser.userId;
        this.finishReason = reason;
        this.finishedAt = new Date();
        this.currentPlayerId = null;
        this.state = BattleState.FINISHED;

        return this.getResult();
    }

    //Verifica se una delle due carte è stata sconfitta
    checkWinner() {

        if (this.state !== BattleState.IN_PROGRESS) {
            throw new Error('La battaglia non è in corso');
        }

        const defeatedPlayers = this.players.filter(
            player => player.card.isDefeated()
        );

        if (defeatedPlayers.length === 0) {
            return null;
        }

        if (defeatedPlayers.length === 2) {
            throw new Error('Entrambe le carte sono sconfitte');
        }

        const winner = this.getOpponent(
            defeatedPlayers[0].userId
        );

        return this.finish(
            winner.userId,
            BattleFinishReasons.KNOCKOUT
        );
    }

    //Restituisce il risultato della battaglia
    getResult() {

        if (
            this.state !== BattleState.FINISHED &&
            this.state !== BattleState.SETTLED
        ) {
            throw new Error('La battaglia non è terminata');
        }

        const winner = this.getPlayer(this.winnerId);
        const loser = this.getPlayer(this.loserId);

        return {

            battleId: this.id,
            state: this.state,
            reason: this.finishReason,
            totalTurns: this.turnNumber,
            finishedAt: this.finishedAt,
            settledAt: this.settledAt,
            winner: {
                userId: winner.userId,
                username: winner.username,
                walletAddress: winner.walletAddress,
                tokenId: winner.tokenId,

                card: {
                    id: winner.card.id,
                    nome: winner.card.nome,
                    immagine: winner.card.immagine,
                    hp: winner.card.hp,
                    maxHp: winner.card.maxHp
                }
            },

            loser: {
                userId: loser.userId,
                username: loser.username,
                walletAddress: loser.walletAddress,
                tokenId: loser.tokenId,

                card: {
                    id: loser.card.id,
                    nome: loser.card.nome,
                    immagine: loser.card.immagine,
                    hp: loser.card.hp,
                    maxHp: loser.card.maxHp
                }
            }
        };
    }

    //Resa
    surrender(userId) {

        if (
            this.state !== BattleState.IN_PROGRESS &&
            this.state !== BattleState.PAUSED
        ) {
            throw new Error(
                'Non è possibile arrendersi in questo momento'
            );
        }

        const opponent = this.getOpponent(userId);

        return this.finish(
            opponent.userId,
            BattleFinishReasons.SURRENDER
        );
    }

    //Verificare che sono entrambi connessi
    areBothConnected() {
        return this.players.every(
            player => player.connected === true
        );
    }

    disconnectPlayer(userId) {
        if (
            this.state !== BattleState.IN_PROGRESS &&
            this.state != BattleState.PAUSED
        ) {
            throw new Error('La battaglia non può essere sospesa');
        }

        const player = this.getPlayer(userId);
        if (!player.connected) {
            return null;
        }

        player.connected = false;
        player.disconnectedAt = new Date();

        this.state = BattleState.PAUSED;

        return {
            battleId: this.id,
            userId: player.userId,
            username: player.username,
            disconnectedAt: player.disconnectedAt,
            state: this.state
        };
    }

    reconnectPlayer(userId) {

        if (this.state !== BattleState.PAUSED) {
            throw new Error(
                'La battaglia non è sospesa'
            );
        }

        const player = this.getPlayer(userId);

        if (player.connected) {
            return null;
        }

        player.connected = true;
        player.disconnectedAt = null;

        if (this.areBothConnected()) {
            this.state = BattleState.IN_PROGRESS;
        }

        return {
            battleId: this.id,
            userId: player.userId,
            username: player.username,
            state: this.state,
            resumed: this.state === BattleState.IN_PROGRESS,
            currentPlayerId: this.currentPlayerId,
            turnNumber: this.turnNumber
        };
    }

    getReconnectionDuration(userId) {
        const player = this.getPlayer(userId);
        if (player.reconnectionExpired) {
            return 0;
        }

        return Math.min(BattleConfig.RECONNECTION_DURATION_MS, player.remainingReconnectionTime);
    }

    consumeReconnectionTime(userId, elapsedTime) {
        const player = this.getPlayer(userId);

        if (
            !Number.isInteger(elapsedTime) || elapsedTime < 0
        ) {
            throw new Error('Tempo di riconnessione non valido');
        }

        player.remainingReconnectionTime = Math.max(0, player.remainingReconnectionTime - elapsedTime);

        return player.remainingReconnectionTime;
    }

    getCancellationResult() {
        if (this.state !== BattleState.CANCELLED) {
            throw new Error('La battaglia non è stata annullata');
        }

        return {
            battleId: this.id,
            state: this.state,
            reason: this.cancelReason,
            totalTurns: this.turnNumber,
            finishedAt: this.finishedAt,
            refundedAt: this.refundedAt,
            refundsCompleted: this.areRefundsCompleted(),
            pendingRefunds: this.getPendingRefunds().length,
            winner: null,
            loser: null,
            players: this.players.map(player => ({
                userId: player.userId,
                username: player.username,
                walletAddress: player.walletAddress,
                tokenId: player.tokenId,
                deposited: player.deposited,
                refunded: player.refunded,

                card: {
                    id: player.card.id,
                    nome: player.card.nome,
                    immagine: player.card.immagine,
                    hp: player.card.hp,
                    maxHp: player.card.maxHp
                }
            }))
        };
    }

    isConcluded() {
        return (
            this.state === BattleState.FINISHED ||
            this.state === BattleState.SETTLED ||
            this.state === BattleState.CANCELLED
        );
    }

    getFinalResult() {
        if (!this.isConcluded()) {
            throw new Error('La battaglia non è ancora conclusa');
        }

        if (this.state === BattleState.CANCELLED) {
            return this.getCancellationResult();
        }

        return this.getResult();
    }

    confirmSettlement() {
        if (this.state === BattleState.SETTLED) {
            return this.getResult();
        }

        if (this.state !== BattleState.FINISHED) {
            throw new Error('Le operazioni finali della battaglia non possono essere confermate');
        }

        this.state = BattleState.SETTLED;
        this.settledAt = new Date();

        return this.getResult();
    }

    getPendingRefunds() {
        if (this.state !== BattleState.CANCELLED) {
            throw new Error('La battaglia non è stata annullata');
        }

        return this.players.filter(
            player => player.deposited && !player.refunded
        );
    }

    areRefundsCompleted() {
        if (this.state !== BattleState.CANCELLED) {
            return false;
        }

        return this.getPendingRefunds().length === 0;
    }

    canBeRemoved() {
        if (this.state === BattleState.SETTLED) {
            return true;
        }

        if (this.state === BattleState.CANCELLED) {
            return this.areRefundsCompleted();
        }

        return false;
    }

    confirmRefund(userId) {
        if (this.state !== BattleState.CANCELLED) {
            throw new Error('La restituzione degli NFT non può essere confermata');
        }

        const player = this.getPlayer(userId);

        if (!player.deposited) {
            throw new Error('Il giocatore non ha depositato alcun NFT');
        }

        if (player.refunded) {
            return this.getCancellationResult();
        }

        player.refunded = true;

        if (this.areRefundsCompleted()) {
            this.refundedAt = new Date();
        }

        return this.getCancellationResult();
    }
}
