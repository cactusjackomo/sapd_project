import assert from 'node:assert/strict';

import { test } from 'node:test';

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

                danno: 20
            },

            mossaComune: {}
        }
    };
}


function createSession() {

    const battle = new Battle(
        createPlayer('1'),
        createPlayer('2')
    );

    battle.confirmDeposit('1');

    battle.confirmDeposit('2');

    const session = new BattleSession(battle);

    session.start();

    return session;
}

test('Sospensione e ripresa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player = battle.getCurrentPlayer();

        t.mock.timers.tick(10000);

        const result = session.disconnectPlayer(
            player.userId
        );

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(player.connected, false);

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        assert.equal(
            result.remainingTurnTime,
            20000
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime(
                player.userId
            ),
            60000
        );

        t.mock.timers.tick(25000);

        assert.equal(
            session.getRemainingTime(),
            20000
        );

        session.reconnectPlayer(player.userId);

        assert.equal(player.connected, true);

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        assert.equal(
            session.getRemainingTime(),
            20000
        );

        assert.equal(
            battle.currentPlayerId,
            player.userId
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 1 SUPERATO - Sospensione e ripresa'
        );

    } finally {

        session.stop();
    }
});


test('Sconfitta per disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            player.userId
        );

        session.disconnectPlayer(player.userId);

        t.mock.timers.tick(59999);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(1);

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            battle.winnerId,
            opponent.userId
        );

        assert.equal(
            battle.loserId,
            player.userId
        );

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 2 SUPERATO - Sconfitta per disconnessione'
        );

    } finally {

        session.stop();
    }
});

test('Doppia disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        t.mock.timers.tick(10000);

        session.disconnectPlayer('2');

        assert.equal(
            session.reconnectionManager.timers.size,
            2
        );

        session.reconnectPlayer('1');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            1
        );

        session.reconnectPlayer('2');

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 3 SUPERATO - Doppia disconnessione'
        );

    } finally {

        session.stop();
    }
});

test('Disconnessione duplicata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        session.disconnectPlayer('1');

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        t.mock.timers.tick(20000);

        assert.equal(
            session.disconnectPlayer('1'),
            null
        );

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime('1'),
            40000
        );

        console.log(
            'TEST 4 SUPERATO - Disconnessione duplicata'
        );

    } finally {

        session.stop();
    }
});

test('Resa durante la sospensione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        session.surrender('2');

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        t.mock.timers.tick(60000);

        assert.equal(battle.winnerId, '1');

        console.log(
            'TEST 5 SUPERATO - Resa durante sospensione'
        );

    } finally {

        session.stop();
    }
});

test('Riconnessione all’ultimo millisecondo', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        session.disconnectPlayer('1');

        t.mock.timers.tick(59999);

        assert.equal(
            session.reconnectionManager.getRemainingTime('1'),
            1
        );

        const result = session.reconnectPlayer('1');

        assert.equal(result.resumed, true);

        assert.equal(
            session.battle.state,
            BattleState.IN_PROGRESS
        );

        t.mock.timers.tick(1);

        assert.equal(
            session.battle.state,
            BattleState.IN_PROGRESS
        );

        console.log(
            'TEST 6 SUPERATO - Riconnessione al limite'
        );

    } finally {

        session.stop();
    }
});

test('Riconnessione tardiva', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        session.disconnectPlayer('1');

        const deadline =
            session.reconnectionManager.getDeadline('1');

        t.mock.timers.setTime(deadline);

        assert.equal(
            session.battle.state,
            BattleState.PAUSED
        );

        assert.throws(
            () => session.reconnectPlayer('1'),
            /Tempo di riconnessione scaduto/
        );

        assert.equal(
            session.battle.state,
            BattleState.FINISHED
        );

        assert.equal(session.battle.winnerId, '2');

        assert.equal(session.battle.loserId, '1');

        assert.equal(
            session.battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 7 SUPERATO - Riconnessione tardiva'
        );

    } finally {

        session.stop();
    }
});


test('Disconnessione del giocatore non di turno', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            player.userId
        );

        t.mock.timers.tick(5000);

        session.disconnectPlayer(opponent.userId);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(player.connected, true);

        assert.equal(opponent.connected, false);

        assert.equal(
            session.getRemainingTime(),
            25000
        );

        assert.throws(
            () => session.executeMove(
                player.userId,
                player.card.moves[0]._id,
                battle.turnNumber
            ),
            /La battaglia non è in corso/
        );

        session.reconnectPlayer(opponent.userId);

        assert.equal(
            battle.currentPlayerId,
            player.userId
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            session.getRemainingTime(),
            25000
        );

        console.log(
            'TEST 8 SUPERATO - Disconnessione avversario'
        );

    } finally {

        session.stop();
    }
});

test('Timeout dopo la riconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            player.userId
        );

        t.mock.timers.tick(20000);

        session.disconnectPlayer(player.userId);

        t.mock.timers.tick(15000);

        session.reconnectPlayer(player.userId);

        assert.equal(
            session.getRemainingTime(),
            10000
        );

        t.mock.timers.tick(9999);

        assert.equal(battle.turnNumber, 1);

        t.mock.timers.tick(1);

        assert.equal(battle.turnNumber, 2);

        assert.equal(
            battle.currentPlayerId,
            opponent.userId
        );

        assert.equal(
            player.consecutiveTimeouts,
            1
        );

        assert.equal(
            session.getRemainingTime(),
            30000
        );

        console.log(
            'TEST 9 SUPERATO - Timeout dopo riconnessione'
        );

    } finally {

        session.stop();
    }
});

test('Disconnessioni ripetute', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player = battle.getCurrentPlayer();

        for (let i = 0; i < 3; i++) {

            t.mock.timers.tick(2000);

            session.disconnectPlayer(player.userId);

            t.mock.timers.tick(5000);

            session.reconnectPlayer(player.userId);
        }

        assert.equal(
            session.getRemainingTime(),
            24000
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            battle.currentPlayerId,
            player.userId
        );

        assert.equal(player.consecutiveTimeouts, 0);

        assert.equal(player.card.hp, 100);

        console.log(
            'TEST 10 SUPERATO - Disconnessioni ripetute'
        );

    } finally {

        session.stop();
    }
});

test('Giocatore estraneo alla battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        assert.throws(
            () => session.disconnectPlayer('999'),
            /Giocatore non presente nella battaglia/
        );

        assert.equal(
            session.battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.getRemainingTime(),
            30000
        );

        console.log(
            'TEST 11 SUPERATO - Giocatore estraneo'
        );

    } finally {

        session.stop();
    }
});