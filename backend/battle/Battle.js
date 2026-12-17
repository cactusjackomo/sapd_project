import { randomUUID, randomInt } from 'node:crypto';

import BattleCard from './BattleCard.js';
import { BattleState } from './BattleState.js';
import { BattleFinishReasons } from '../constants/BattleConstants.js';
import { disconnect } from 'node:cluster';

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
            this.createPlayer(player1),
            this.createPlayer(player2)
        ];
        this.currentPlayerId = null;
        this.turnNumber = 0;
        this.winnerId = null;
        this.finishReason = null;
        this.createdAt = new Date();
        this.finishedAt = null;
    }

    createPlayer(player) {

        return {
            userId: String(player.userId),
            username: player.username,

            walletAddress: player.walletAddress,
            tokenId: String(player.tokenId),

            card: new BattleCard(player.card),
            deposited: false,
            consecutiveTimeouts: 0,

            connected: true,
            disconnectedAt: null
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
    }
}

cancel() {

    if (this.state !== BattleState.WAITING_FOR_DEPOSITS) {
        throw new Error(
            'La battaglia non può essere annullata'
        );
    }

    this.state = BattleState.CANCELLED;

    this.finishedAt = new Date();

    this.loserId = null;
}

//COIN_TOSS state
tossCoin(){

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
    
    this.firstPlayerId = firstPlayer.userId;
    this.currentPlayerId = firstPlayer.userId;

    this.turnNumber = 1;
    this.state = BattleState.IN_PROGRESS;

    return {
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
        throw new Error('La battaglia non può essere conclusa')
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
            throw new Error('Risultato del knockout non valido')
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
        winner: {
            userId: winner.userId,
            username: winner.username,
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
areBothConnected(){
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



}









