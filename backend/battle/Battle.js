import { randomUUID, randomInt } from 'node:crypto';

import BattleCard from './BattleCard.js';
import { BattleState } from './BattleState.js';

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

            consecutiveTimeouts: 0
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

}



