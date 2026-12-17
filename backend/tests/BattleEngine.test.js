import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';
import BattleEngine from '../battle/BattleEngine.js';

import { BattleState } from '../battle/BattleState.js';
import { CardTypes } from '../constants/CardTypes.js';

import {
    MoveCategories,
    MoveTypes,
    MoveEffects
} from '../constants/MoveConstants.js';

import {
    BattleFinishReasons
} from '../constants/BattleConstants.js';


const engine = new BattleEngine();


function createPlayer(userId) {

    return {

        userId,

        username: `Giocatore ${userId}`,

        walletAddress: `wallet${userId}`,

        tokenId: userId,

        card: {

            _id: `card${userId}`,

            nome: `Carta ${userId}`,

            tipo: CardTypes.MENSA,

            hp: 100,

            mossaPersonalizzata: {

                _id: `attack${userId}`,

                nome: 'Attacco',

                categoria: MoveCategories.PERSONALIZZATA,

                tipologia: MoveTypes.DANNO,

                danno: 30
            },

            mossaComune: {

                _id: 'halfHeal',

                nome: 'Mezza cura',

                categoria: MoveCategories.COMUNE,

                tipologia: MoveTypes.EFFETTO,

                sideEffect: MoveEffects.HALF_HEAL
            }
        }
    };
}


function createStartedBattle() {

    const battle = new Battle(
        createPlayer('1'),
        createPlayer('2')
    );

    battle.confirmDeposit('1');
    battle.confirmDeposit('2');

    battle.tossCoin();

    return battle;
}




const waitingBattle = new Battle(
    createPlayer('1'),
    createPlayer('2')
);

assert.throws(
    () => engine.executeMove(
        waitingBattle,
        '1',
        'attack1'
    ),
    /La battaglia non è in corso/
);

console.log('TEST 1 SUPERATO - Battaglia non iniziata');




const battle = createStartedBattle();

const attacker = battle.getCurrentPlayer();

const defender = battle.getOpponent(
    attacker.userId
);

assert.throws(
    () => engine.executeMove(
        battle,
        defender.userId,
        defender.card.moves[0]._id
    ),
    /Non è il tuo turno/
);

assert.equal(battle.turnNumber, 1);

console.log('TEST 2 SUPERATO - Mossa fuori turno');



assert.throws(
    () => engine.executeMove(
        battle,
        attacker.userId,
        defender.card.moves[0]._id
    ),
    /Mossa non disponibile/
);

assert.equal(battle.turnNumber, 1);

console.log('TEST 3 SUPERATO - Mossa non posseduta');




attacker.consecutiveTimeouts = 2;

const result = engine.executeMove(
    battle,
    attacker.userId,
    attacker.card.moves[0]._id
);

assert.equal(result.action.damage, 30);

assert.equal(defender.card.hp, 70);

assert.equal(attacker.consecutiveTimeouts, 0);

assert.equal(battle.currentPlayerId, defender.userId);

assert.equal(battle.turnNumber, 2);

assert.equal(result.battleResult, null);

console.log('TEST 4 SUPERATO - Attacco valido');



const healResult = engine.executeMove(
    battle,
    defender.userId,
    'halfHeal'
);

assert.equal(healResult.action.type, 'EFFECT');

assert.equal(healResult.action.healedHp, 30);

assert.equal(defender.card.hp, 100);

assert.equal(defender.card.sideEffectUses, 1);

assert.equal(battle.currentPlayerId, attacker.userId);

assert.equal(battle.turnNumber, 3);

console.log('TEST 5 SUPERATO - Esecuzione effetto');





attacker.card.commonMoveBlockedTurns = 1;

attacker.consecutiveTimeouts = 2;

assert.throws(
    () => engine.executeMove(
        battle,
        attacker.userId,
        'halfHeal'
    ),
    /La mossa comune è temporaneamente bloccata/
);

assert.equal(battle.turnNumber, 3);

assert.equal(attacker.consecutiveTimeouts, 2);

assert.equal(battle.currentPlayerId, attacker.userId);

console.log('TEST 6 SUPERATO - Mossa comune bloccata');




engine.executeMove(
    battle,
    attacker.userId,
    attacker.card.moves[0]._id
);

assert.equal(attacker.card.commonMoveBlockedTurns, 0);

assert.equal(attacker.consecutiveTimeouts, 0);

assert.equal(defender.card.hp, 70);

assert.equal(battle.turnNumber, 4);

console.log('TEST 7 SUPERATO - Scadenza blocco');





attacker.card.takeDamage(90);

const finalResult = engine.executeMove(
    battle,
    defender.userId,
    defender.card.moves[0]._id
);

assert.equal(attacker.card.hp, 0);

assert.equal(battle.state, BattleState.FINISHED);

assert.equal(battle.winnerId, defender.userId);

assert.equal(
    battle.finishReason,
    BattleFinishReasons.KNOCKOUT
);

assert.equal(finalResult.nextTurn, null);

assert.equal(battle.turnNumber, 4);

assert.equal(
    finalResult.battleResult.winner.userId,
    defender.userId
);

console.log('TEST 8 SUPERATO - Attacco decisivo');



assert.throws(
    () => engine.executeMove(
        battle,
        defender.userId,
        defender.card.moves[0]._id
    ),
    /La battaglia non è in corso/
);

console.log('TEST 9 SUPERATO - Battaglia terminata');

console.log('\nTUTTI I TEST SUPERATI');