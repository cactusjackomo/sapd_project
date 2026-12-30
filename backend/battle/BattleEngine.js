import DamageStrategy from './strategies/DamageStrategy.js';
import SideEffectStrategy from './strategies/SideEffectStrategy.js';
import { MoveCategories, MoveTypes } from '../constants/MoveConstants.js';
import { BattleState } from './BattleState.js';
import { BattleConfig, BattleFinishReasons } from '../constants/BattleConstants.js';

export default class BattleEngine {

    constructor() {
        this.strategies = {
            [MoveTypes.DANNO]: new DamageStrategy(),
            [MoveTypes.EFFETTO]: new SideEffectStrategy()
        };
    }


    getMove(card, moveId) {
        if (moveId == null) {
            throw new Error(
                'Identificativo della mossa mancante'
            );
        }

        const move = card.moves.find(
            move => move?._id != null &&
                    String(move._id) === String(moveId)
        );

        if (!move) {
            throw new Error(
                'Mossa non disponibile per questa carta'
            );
        }

        return move;
    }


    validateMove(card, move) {

    // Le mosse personalizzate non hanno limiti di utilizzo
    if (move.categoria !== MoveCategories.COMUNE) {
        return;
    }

    // Controllo del blocco temporaneo causato dal Corso L
    if (card.commonMoveBlockedTurns > 0) {

        throw new Error(
            'La mossa comune è temporaneamente bloccata'
        );
    }

    // Controllo degli utilizzi rimanenti
    if (card.isCommonMoveExhausted()) {

        throw new Error(
            'Hai esaurito gli utilizzi della mossa comune'
        );
    }
}


    executeMove(battle, userId, moveId) {

        if (battle.state !== BattleState.IN_PROGRESS) {
            throw new Error('La battaglia non è in corso');
        }

        const attacker = battle.getPlayer(userId);

        if (!battle.isPlayerTurn(userId)) {
            throw new Error('Non è il tuo turno');
        }

        const defender = battle.getOpponent(userId);

        if (
            attacker.card.isDefeated() ||
            defender.card.isDefeated()
        ) {
            throw new Error('Il combattimento è terminato');
        }

        const move = this.getMove(
            attacker.card,
            moveId
        );

        console.log('MOSSA SELEZIONATA:', {
        moveId,
        nome: move.nome,
        categoria: move.categoria,
        tipologia: move.tipologia,
        sideEffect: move.sideEffect
    });

        this.validateMove(attacker.card, move);

        if (!Object.hasOwn(this.strategies, move.tipologia)) {
            throw new Error('Tipologia di mossa non valida');
        }

        const strategy = this.strategies[move.tipologia];

        const actionResult = strategy.execute(
            attacker.card,
            defender.card,
            move
        );

        attacker.consecutiveTimeouts = 0;

        const battleResult = battle.checkWinner();

        let nextTurn = null;

        if (!battleResult) {
            nextTurn = battle.nextTurn();
        }

        return {
            battleId: battle.id,
            attackerId: attacker.userId,
            defenderId: defender.userId,
            action: actionResult,
            state: battle.state,
            nextTurn,
            battleResult
        };
    }

    handleTimeout(battle, expectedTurnNumber) {

    if (battle.state !== BattleState.IN_PROGRESS) {
        return null;
    }

    if (battle.turnNumber !== expectedTurnNumber) {
        return null;
    }

    const player = battle.getCurrentPlayer();

    if (!player) {
        throw new Error('Nessun giocatore di turno');
    }

    const opponent = battle.getOpponent(player.userId);
    player.consecutiveTimeouts++;
    let battleResult = null;
    let nextTurn = null;

    if (
        player.consecutiveTimeouts >=
        BattleConfig.MAX_CONSECUTIVE_TIMEOUTS
    ) {

        battleResult = battle.finish(
            opponent.userId,
            BattleFinishReasons.TIMEOUT
        );

    } else {
        nextTurn = battle.nextTurn();
    }

    return {

        battleId: battle.id,
        type: 'TIMEOUT',
        playerId: player.userId,
        username: player.username,
        consecutiveTimeouts: player.consecutiveTimeouts,
        remainingTimeouts: Math.max(
            0,
            BattleConfig.MAX_CONSECUTIVE_TIMEOUTS -
            player.consecutiveTimeouts
        ),
        state: battle.state,
        nextTurn,
        battleResult

    };
}
}