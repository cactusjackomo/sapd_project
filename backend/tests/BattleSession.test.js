import assert from 'node:assert/strict';

import { setTimeout as sleep } from 'node:timers/promises';

import Battle from '../battle/Battle.js';

import BattleSession from '../battle/BattleSession.js';

import { BattleState } from '../battle/BattleState.js';

import { CardTypes } from '../constants/CardTypes.js';

import {
    MoveCategories,
    MoveTypes
} from '../constants/MoveConstants.js';

import {
    BattleFinishReasons
} from '../constants/BattleConstants.js';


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

            mossaComune: {}
        }
    };
}


function createSession(duration = 30000) {

    const battle = new Battle(
        createPlayer('1'),
        createPlayer('2')
    );

    battle.confirmDeposit('1');
    battle.confirmDeposit('2');

    const session = new BattleSession(
        battle,
        duration
    );

    session.start();

    return session;
}


const session = createSession();

try {

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.IN_PROGRESS
    );

    assert.equal(battle.turnNumber, 1);

    assert.equal(
        session.turnManager.isRunning(),
        true
    );

    assert.ok(session.getRemainingTime() > 0);

    console.log('TEST 1 SUPERATO - Avvio sessione');


    const player = battle.getCurrentPlayer();

    const opponent = battle.getOpponent(player.userId);

    const previousDeadline = session.turnManager.deadline;

    assert.throws(
        () => session.executeMove(
            player.userId,
            'invalidMove',
            battle.turnNumber
        ),
        /Mossa non disponibile/
    );

    assert.equal(
        session.turnManager.deadline,
        previousDeadline
    );

    assert.equal(battle.turnNumber, 1);

    assert.equal(
        session.turnManager.isRunning(),
        true
    );

    console.log('TEST 2 SUPERATO - Timer invariato');


    const previousTimer = session.turnManager.timer;

    const result = session.executeMove(
        player.userId,
        player.card.moves[0]._id,
        battle.turnNumber
    );

    assert.equal(opponent.card.hp, 70);

    assert.equal(battle.turnNumber, 2);

    assert.equal(
        battle.currentPlayerId,
        opponent.userId
    );

    assert.equal(
        session.turnManager.isRunning(),
        true
    );

    assert.notEqual(
        session.turnManager.timer,
        previousTimer
    );

    assert.ok(result.deadline);

    console.log('TEST 3 SUPERATO - Nuovo timer');


    assert.throws(
        () => session.executeMove(
            player.userId,
            player.card.moves[0]._id,
            1
        ),
        /Il turno non è più valido/
    );

    assert.equal(battle.turnNumber, 2);

    console.log('TEST 4 SUPERATO - Richiesta obsoleta');



        session.surrender(player.userId);

    assert.equal(
        battle.state,
        BattleState.FINISHED
    );

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    assert.equal(session.getRemainingTime(), 0);

    console.log('TEST 5 SUPERATO - Resa');

} finally {

    session.stop();
}




const timeoutSession = createSession(500);

try {

    const battle = timeoutSession.battle;

    const player = battle.getCurrentPlayer();

    const opponent = battle.getOpponent(player.userId);

    await sleep(600);

    assert.equal(player.consecutiveTimeouts, 1);

    assert.equal(battle.turnNumber, 2);

    assert.equal(
        battle.currentPlayerId,
        opponent.userId
    );

    assert.equal(
        timeoutSession.turnManager.isRunning(),
        true
    );

    console.log('TEST 6 SUPERATO - Timeout automatico');

} finally {

    timeoutSession.stop();
}



const finalSession = createSession(100);

try {

    const battle = finalSession.battle;

    const firstPlayer = battle.getCurrentPlayer();

    const opponent = battle.getOpponent(
        firstPlayer.userId
    );

    const testDeadline = Date.now() + 5000;

    while (
        battle.state === BattleState.IN_PROGRESS &&
        Date.now() < testDeadline
    ) {
        await sleep(20);
    }

    assert.equal(firstPlayer.consecutiveTimeouts, 3);

    assert.equal(opponent.consecutiveTimeouts, 2);

    assert.equal(
        battle.state,
        BattleState.FINISHED
    );

    assert.equal(battle.winnerId, opponent.userId);

    assert.equal(
        battle.finishReason,
        BattleFinishReasons.TIMEOUT
    );

    assert.equal(
        finalSession.turnManager.isRunning(),
        false
    );

    console.log('TEST 7 SUPERATO - Sconfitta automatica');

} finally {

    finalSession.stop();
}

console.log('\nTUTTI I TEST SUPERATI');