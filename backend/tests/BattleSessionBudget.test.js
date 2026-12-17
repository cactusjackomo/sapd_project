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

test('Consumo automatico del budget', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player = session.battle.getPlayer('1');

        const disconnection =
            session.disconnectPlayer('1');

        assert.equal(
            disconnection.reconnectionDuration,
            60000
        );

        t.mock.timers.tick(25000);

        const result = session.reconnectPlayer('1');

        assert.equal(
            result.elapsedReconnectionTime,
            25000
        );

        assert.equal(
            result.remainingReconnectionTime,
            95000
        );

        assert.equal(
            player.remainingReconnectionTime,
            95000
        );

        assert.equal(
            session.battle.state,
            BattleState.IN_PROGRESS
        );

        console.log(
            'TEST 1 SUPERATO - Consumo automatico'
        );

    } finally {

        session.stop();
    }
});

test('Disconnessioni multiple', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player = session.battle.getPlayer('1');

        session.disconnectPlayer('1');

        t.mock.timers.tick(25000);

        session.reconnectPlayer('1');

        assert.equal(
            player.remainingReconnectionTime,
            95000
        );

        session.disconnectPlayer('1');

        t.mock.timers.tick(40000);

        session.reconnectPlayer('1');

        assert.equal(
            player.remainingReconnectionTime,
            55000
        );

        const result = session.disconnectPlayer('1');

        assert.equal(
            result.reconnectionDuration,
            55000
        );

        assert.equal(
            session.reconnectionManager.getDuration('1'),
            55000
        );

        console.log(
            'TEST 2 SUPERATO - Disconnessioni multiple'
        );

    } finally {

        session.stop();
    }
});

test('Budget indipendenti', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player1 = session.battle.getPlayer('1');

        const player2 = session.battle.getPlayer('2');

        session.disconnectPlayer('1');

        t.mock.timers.tick(25000);

        session.reconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(10000);

        session.reconnectPlayer('2');

        assert.equal(
            player1.remainingReconnectionTime,
            95000
        );

        assert.equal(
            player2.remainingReconnectionTime,
            110000
        );

        console.log(
            'TEST 3 SUPERATO - Budget indipendenti'
        );

    } finally {

        session.stop();
    }
});

test('Scadenza singola riconnessione', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player = session.battle.getPlayer('1');

        session.disconnectPlayer('1');

        t.mock.timers.tick(60000);

        assert.equal(
            player.remainingReconnectionTime,
            60000
        );

        assert.equal(
            player.reconnectionExpired,
            true
        );

        assert.equal(
            session.battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            session.battle.winnerId,
            '2'
        );

        assert.equal(

            session.battle.finishReason,

            BattleFinishReasons.DISCONNECTION

        );

        console.log(
            'TEST 4 SUPERATO - Scadenza singola'
        );

    } finally {

        session.stop();
    }
});

test('Esaurimento budget complessivo', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player = session.battle.getPlayer('1');

        session.disconnectPlayer('1');

        t.mock.timers.tick(50000);

        session.reconnectPlayer('1');

        assert.equal(
            player.remainingReconnectionTime,
            70000
        );

        session.disconnectPlayer('1');

        t.mock.timers.tick(50000);

        session.reconnectPlayer('1');

        assert.equal(
            player.remainingReconnectionTime,
            20000
        );

        const result = session.disconnectPlayer('1');

        assert.equal(
            result.reconnectionDuration,
            20000
        );

        t.mock.timers.tick(19999);

        assert.equal(
            session.battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(1);

        assert.equal(
            player.remainingReconnectionTime,
            0
        );

        assert.equal(
            player.reconnectionExpired,
            true
        );

        assert.equal(
            session.battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            session.battle.winnerId,
            '2'
        );

        console.log(
            'TEST 5 SUPERATO - Budget esaurito'
        );

    } finally {

        session.stop();
    }
});

test('Disconnessione duplicata e budget', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player = session.battle.getPlayer('1');

        session.disconnectPlayer('1');

        t.mock.timers.tick(10000);

        const duplicate = session.disconnectPlayer('1');

        assert.equal(duplicate, null);

        t.mock.timers.tick(5000);

        session.reconnectPlayer('1');

        assert.equal(
            player.remainingReconnectionTime,
            105000
        );

        console.log(
            'TEST 6 SUPERATO - Disconnessione duplicata'
        );

    } finally {

        session.stop();
    }
});

test('Budget persistente dopo una mossa', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player = battle.getCurrentPlayer();

        session.disconnectPlayer(player.userId);

        t.mock.timers.tick(20000);

        session.reconnectPlayer(player.userId);

        assert.equal(
            player.remainingReconnectionTime,
            100000
        );

        session.executeMove(

            player.userId,

            player.card.moves[0]._id,

            battle.turnNumber

        );

        assert.equal(
            player.remainingReconnectionTime,
            100000
        );

        console.log(
            'TEST 7 SUPERATO - Budget persistente'
        );

    } finally {

        session.stop();
    }
});

test('Riconnessione tardiva e budget', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const player = session.battle.getPlayer('1');

        session.disconnectPlayer('1');

        const deadline =
            session.reconnectionManager.getDeadline('1');

        t.mock.timers.setTime(deadline);

        assert.throws(

            () => session.reconnectPlayer('1'),

            /Tempo di riconnessione scaduto/

        );

        assert.equal(
            player.remainingReconnectionTime,
            60000
        );

        assert.equal(
            player.reconnectionExpired,
            true
        );

        assert.equal(
            session.battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 8 SUPERATO - Riconnessione tardiva'
        );

    } finally {

        session.stop();
    }
});