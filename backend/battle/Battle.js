import BattleState from './BattleState.js';

export default class Battle {

    constructor(id, player1, player2) {

        this.id = id;

        this.players = {
            player1: this.initializePlayer(player1),
            player2: this.initializePlayer(player2)
        };

        this.state = BattleState.TURN_SELECTION;

        this.currentPlayer = 'player1';

        this.turn = 1;

        this.winner = null;

        this.history = [];
    }

    initializePlayer(player) {

        const card = player.card;

        if (!card.mossaPersonalizzata || !card.mossaComune) {
            throw new Error(
                'La carta non possiede entrambe le mosse'
            );
        }

        return {
            userId: String(player.userId),

            card: {
                id: String(card._id),
                nome: card.nome,
                tipo: card.tipo,
                immagine: card.immagine,

                hp: card.hp,
                maxHp: card.hp,

                moves: [
                    card.mossaPersonalizzata,
                    card.mossaComune
                ].map(move => ({
                    ...move,
                    _id: String(move._id)
                })),
                sideEffectUses: 0,

                commonMoveBlockedTurns: 0
            }
        };
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayer];
    }

    getOpponent() {

        return this.currentPlayer === 'player1'
            ? this.players.player2
            : this.players.player1;
    }

    switchTurn() {

        this.currentPlayer =
            this.currentPlayer === 'player1'
                ? 'player2'
                : 'player1';

        this.turn++;
    }

    addEvent(event) {

        this.history.push({
            ...event,
            turn: this.turn
        });
    }

    endBattle(winnerId) {

        this.winner = winnerId;

        this.state = BattleState.MATCH_ENDED;
    }

    isFinished() {

        return this.state === BattleState.MATCH_ENDED;
    }
}