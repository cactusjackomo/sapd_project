import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';
import BattleEngine from '../battle/BattleEngine.js';

import { BattleState } from '../battle/BattleState.js';
import { CardTypes } from '../constants/CardTypes.js';

import {
    BattleFinishReasons
} from '../constants/BattleConstants.js';

import {
    MoveCategories,
    MoveTypes
} from '../constants/MoveConstants.js';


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

                danno: 10
            },

            mossaComune: {}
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

assert.equal(
    engine.handleTimeout(waitingBattle, 0),
    null
);

console.log('TEST 1 SUPERATO - Battaglia non iniziata');


const battle = createStartedBattle();

const player = battle.getCurrentPlayer();

const opponent = battle.getOpponent(player.userId);

const firstTurn = battle.turnNumber;

const result = engine.handleTimeout(
    battle,
    firstTurn
);

assert.equal(player.consecutiveTimeouts, 1);

assert.equal(opponent.consecutiveTimeouts, 0);

assert.equal(battle.currentPlayerId, opponent.userId);

assert.equal(battle.turnNumber, 2);

assert.equal(result.remainingTimeouts, 2);

assert.equal(result.battleResult, null);

console.log('TEST 2 SUPERATO - Primo timeout');



const obsoleteResult = engine.handleTimeout(
    battle,
    firstTurn
);

assert.equal(obsoleteResult, null);

assert.equal(opponent.consecutiveTimeouts, 0);

assert.equal(battle.turnNumber, 2);

console.log('TEST 3 SUPERATO - Timeout obsoleto');



engine.executeMove(
    battle,
    opponent.userId,
    opponent.card.moves[0]._id
);

engine.handleTimeout(
    battle,
    battle.turnNumber
);

assert.equal(player.consecutiveTimeouts, 2);

assert.equal(opponent.consecutiveTimeouts, 0);

assert.equal(
    battle.state,
    BattleState.IN_PROGRESS
);

console.log('TEST 4 SUPERATO - Secondo timeout');


engine.executeMove(
    battle,
    opponent.userId,
    opponent.card.moves[0]._id
);

engine.executeMove(
    battle,
    player.userId,
    player.card.moves[0]._id
);

assert.equal(player.consecutiveTimeouts, 0);

console.log('TEST 5 SUPERATO - Reset timeout');



const finalBattle = createStartedBattle();

const losingPlayer = finalBattle.getCurrentPlayer();

const winningPlayer = finalBattle.getOpponent(
    losingPlayer.userId
);

for (let i = 0; i < 2; i++) {

    engine.handleTimeout(
        finalBattle,
        finalBattle.turnNumber
    );

    engine.executeMove(
        finalBattle,
        winningPlayer.userId,
        winningPlayer.card.moves[0]._id
    );
}

const finalResult = engine.handleTimeout(
    finalBattle,
    finalBattle.turnNumber
);

assert.equal(losingPlayer.consecutiveTimeouts, 3);

assert.equal(
    finalBattle.state,
    BattleState.FINISHED
);

assert.equal(
    finalBattle.winnerId,
    winningPlayer.userId
);

assert.equal(
    finalBattle.finishReason,
    BattleFinishReasons.TIMEOUT
);

assert.equal(finalResult.nextTurn, null);

assert.equal(finalResult.remainingTimeouts, 0);

assert.equal(losingPlayer.card.hp, 80);

console.log('TEST 6 SUPERATO - Sconfitta per timeout');





assert.equal(
    engine.handleTimeout(
        finalBattle,
        finalBattle.turnNumber
    ),
    null
);

assert.equal(losingPlayer.consecutiveTimeouts, 3);

assert.equal(
    finalBattle.winnerId,
    winningPlayer.userId
);

console.log('TEST 7 SUPERATO - Battaglia terminata');




const blockedBattle = createStartedBattle();

const blockedPlayer = blockedBattle.getCurrentPlayer();

blockedPlayer.card.commonMoveBlockedTurns = 1;

engine.handleTimeout(
    blockedBattle,
    blockedBattle.turnNumber
);

assert.equal(
    blockedPlayer.card.commonMoveBlockedTurns,
    0
);

assert.equal(blockedPlayer.consecutiveTimeouts, 1);

console.log('TEST 8 SUPERATO - Scadenza blocco');

console.log('\nTUTTI I TEST SUPERATI');