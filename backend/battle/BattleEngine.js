import Battle from './Battle.js';
import BattleState from './BattleState.js';

import DamageStrategy from './strategies/DamageStrategy.js';
import SideEffectStrategy from './strategies/SideEffectStrategy.js';

export default class BattleEngine {

    constructor() {

        this.strategies = {
            Danno: new DamageStrategy(),
            Effetto: new SideEffectStrategy()
        };
    }

    startBattle(id, player1, player2) {

        return new Battle(id, player1, player2);
    }

    //Verifica se un giocatore è autorizzato a eseguire una mossa in un determinato momento
    validateTurn(battle, userId, expectedTurn) {

    if (battle.isFinished()) {
        throw new Error('La battaglia è terminata');
    }

    if (battle.state !== BattleState.TURN_SELECTION) {
        throw new Error('Non è possibile eseguire una mossa');
    }

    if (battle.turn !== expectedTurn) {
        throw new Error('Il turno non è più valido');
    }

    const currentPlayer = battle.getCurrentPlayer();

    if (currentPlayer.userId !== String(userId)) {
        throw new Error('Non è il tuo turno');
    }
}

//Determina se una mossa è utilizzabile in base alle condizioni attuali della carta
isMoveAvailable(attacker, move) {

    if (move.categoria === 'Comune') {

        if (attacker.commonMoveBlockedTurns > 0) {
            return false;
        }

        if (
            move.sideEffect === 'FULL_HEAL' &&
            attacker.sideEffectUses >= 1
        ) {
            return false;
        }

        if (
            move.sideEffect === 'HALF_HEAL' &&
            attacker.sideEffectUses >= 2
        ) {
            return false;
        }
    }

    return true;
}

//Resituisce solo le mosse che il giocatore corrente può utilizzare
getAvailableMoves(battle) {

    if (battle.state !== BattleState.TURN_SELECTION) {
        return [];
    }

    const attacker = battle.getCurrentPlayer().card;

    return attacker.moves.filter(
        move => this.isMoveAvailable(attacker, move)
    );
}

//Verifica che la carta possieda realmente la mossa richiesta, e che sia attualmente utilizzabile
validateMove(attacker, moveId) {

    const move = attacker.moves.find(
        move => String(move._id) === String(moveId)
    );

    if (!move) {
        throw new Error(
            'La carta non possiede questa mossa'
        );
    }

    if (!this.isMoveAvailable(attacker, move)) {
        throw new Error(
            'La mossa selezionata non è disponibile'
        );
    }

    return move;
}

//Decrementa il contatore relativo al blocco della mossa comune
updateEffects(attacker) {

    if (attacker.commonMoveBlockedTurns > 0) {

        attacker.commonMoveBlockedTurns--;

    }
}

//Controllo del vincitore
checkWinner(battle) {

    const player1 = battle.players.player1;
    const player2 = battle.players.player2;

    if (player1.card.isDefeated()) {

        battle.endBattle(player2.userId);

        return player2.userId;
    }

    if (player2.card.isDefeated()) {

        battle.endBattle(player1.userId);

        return player1.userId;
    }

    return null;
}

//Utilizza tutti i metodi per eseguire un turno completo
executeMove(battle, userId, moveId, expectedTurn) {

    // 1. Validazione del turno
    this.validateTurn(battle, userId, expectedTurn);

    // 2. Recupero dei giocatori
    const attackerPlayer = battle.getCurrentPlayer();
    const defenderPlayer = battle.getOpponent();

    const attacker = attackerPlayer.card;
    const defender = defenderPlayer.card;

    // 3. Validazione della mossa
    const move = this.validateMove(attacker, moveId);

    // 4. Recupero della strategia
    const strategy = this.strategies[move.tipologia];

    if (!strategy) {
        throw new Error('Strategia non riconosciuta');
    }

    // 5. Salvataggio dello stato prima dell'esecuzione
    const previousPlayers = structuredClone(battle.players);

    battle.state = BattleState.RESOLVING_ACTIONS;

    let result;

    try {

        // 6. Esecuzione della mossa
        result = strategy.execute(
            attacker,
            defender,
            move
        );

    } catch (error) {

        // Ripristino dello stato in caso di errore
        battle.players = previousPlayers;
        battle.state = BattleState.TURN_SELECTION;

        throw error;
    }

    // 7. Aggiornamento degli effetti
    this.updateEffects(attacker);

    // 8. Registrazione dell'evento
    battle.addEvent({
        ...result,
        attackerId: attackerPlayer.userId,
        defenderId: defenderPlayer.userId,
        moveId: String(move._id)
    });

    // 9. Controllo del vincitore
    const winner = this.checkWinner(battle);

    // 10. Cambio turno se la partita continua
    if (winner === null) {

        battle.switchTurn();

        battle.state = BattleState.TURN_SELECTION;
    }

    // 11. Restituzione del risultato
    return {
        result,
        state: battle.state,
        turn: battle.turn,
        winner: battle.winner,

        currentPlayer: battle.isFinished()
            ? null
            : battle.getCurrentPlayer().userId,

        players: battle.players,

        availableMoves: this.getAvailableMoves(battle)
    };
}



}