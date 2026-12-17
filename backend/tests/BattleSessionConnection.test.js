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
    BattleFinishReasons, BattleCancelReasons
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


test('Scadenza del primo giocatore disconnesso', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const player1 = battle.getPlayer('1');

        const player2 = battle.getPlayer('2');

        session.disconnectPlayer('1');

        t.mock.timers.tick(20000);

        session.disconnectPlayer('2');

        t.mock.timers.tick(40000);

        assert.equal(
            player1.reconnectionExpired,
            true
        );

        assert.equal(
            player2.reconnectionExpired,
            false
        );

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            false
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer('2'),
            true
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime('2'),
            20000
        );

        console.log(
            'TEST 12 SUPERATO - Attesa secondo giocatore'
        );

    } finally {

        session.stop();
    }
});

test('Vittoria dopo doppia disconnessione', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        t.mock.timers.tick(20000);

        session.disconnectPlayer('2');

        t.mock.timers.tick(40000);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(10000);

        const result = session.reconnectPlayer('2');

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            result.battleResult.winner.userId,
            '2'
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
            'TEST 13 SUPERATO - Vittoria dopo riconnessione'
        );

    } finally {

        session.stop();
    }
});

test('Riconnessione del giocatore già scaduto', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        t.mock.timers.tick(20000);

        session.disconnectPlayer('2');

        t.mock.timers.tick(40000);

        assert.throws(

            () => session.reconnectPlayer('1'),

            /Tempo di riconnessione scaduto/

        );

        assert.equal(
            battle.getPlayer('1').connected,
            false
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(battle.winnerId, null);

        console.log(
            'TEST 14 SUPERATO - Riconnessione vietata'
        );

    } finally {

        session.stop();
    }
});

test('Entrambi si riconnettono entro il limite', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        const currentPlayerId =
            battle.currentPlayerId;

        t.mock.timers.tick(5000);

        session.disconnectPlayer('1');

        t.mock.timers.tick(10000);

        session.disconnectPlayer('2');

        t.mock.timers.tick(10000);

        const result1 = session.reconnectPlayer('1');

        assert.equal(result1.battleResult, null);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(10000);

        const result2 = session.reconnectPlayer('2');

        assert.equal(result2.battleResult, null);

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            battle.currentPlayerId,
            currentPlayerId
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            session.getRemainingTime(),
            25000
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            100000
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            100000
        );

        console.log(
            'TEST 15 SUPERATO - Ripresa dopo doppia disconnessione'
        );

    } finally {

        session.stop();
    }
});

test('Scadenza pendente durante riconnessione', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        t.mock.timers.tick(20000);

        session.disconnectPlayer('2');

        t.mock.timers.setTime(70000);

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            false
        );

        const result = session.reconnectPlayer('2');

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(
            result.battleResult.winner.userId,
            '2'
        );

        console.log(
            'TEST 16 SUPERATO - Scadenza pendente'
        );

    } finally {

        session.stop();
    }
});

test('Annullamento per doppia disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        t.mock.timers.tick(20000);

        session.disconnectPlayer('2');

        t.mock.timers.tick(40000);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(19999);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(1);

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(
            battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(battle.currentPlayerId, null);

        assert.equal(battle.finishReason, null);

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            battle.getPlayer('2').reconnectionExpired,
            true
        );

        assert.equal(
            battle.finishedAt.getTime(),
            80000
        );

        console.log(
            'TEST 17 SUPERATO - Annullamento battaglia'
        );

    } finally {

        session.stop();
    }
});

test('Disconnessione simultanea', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(60000);

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            60000
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            60000
        );

        console.log(
            'TEST 18 SUPERATO - Disconnessione simultanea'
        );

    } finally {

        session.stop();
    }
});

test('Risultato annullamento battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(60000);

        const result = battle.getCancellationResult();

        assert.equal(result.battleId, battle.id);

        assert.equal(
            result.state,
            BattleState.CANCELLED
        );

        assert.equal(
            result.reason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(result.winner, null);

        assert.equal(result.loser, null);

        assert.equal(result.players.length, 2);

        for (const player of result.players) {

            const originalPlayer = battle.getPlayer(
                player.userId
            );

            assert.equal(
                player.tokenId,
                originalPlayer.tokenId
            );

            assert.equal(
                player.walletAddress,
                originalPlayer.walletAddress
            );

            assert.equal(player.deposited, true);
        }

        console.log(
            'TEST 19 SUPERATO - Risultato annullamento'
        );

    } finally {

        session.stop();
    }
});

test('Eliminazione timer dopo annullamento', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(60000);

        assert.equal(
            session.battle.state,
            BattleState.CANCELLED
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

        assert.equal(
            session.getRemainingTime(),
            0
        );

        t.mock.timers.tick(120000);

        assert.equal(
            session.battle.state,
            BattleState.CANCELLED
        );

        console.log(
            'TEST 20 SUPERATO - Eliminazione timer'
        );

    } finally {

        session.stop();
    }
});

test('Protezione annullamento non valido', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();

    try {

        const battle = session.battle;

        assert.throws(

            () => battle.cancel(
                BattleCancelReasons.DOUBLE_DISCONNECTION
            ),

            /La battaglia non può essere annullata/

        );

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        assert.throws(

            () => battle.cancel(
                BattleCancelReasons.DOUBLE_DISCONNECTION
            ),

            /Non sono scadute entrambe le riconnessioni/

        );

        assert.throws(

            () => battle.cancel('INVALID_REASON'),

            /Motivo di annullamento non valido/

        );

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        console.log(
            'TEST 21 SUPERATO - Protezione annullamento'
        );

    } finally {

        session.stop();
    }
});

test('Annullamento durante attesa depositi', () => {

    const battle = new Battle(

        createPlayer('1'),

        createPlayer('2')

    );

    battle.confirmDeposit('1');

    const result = battle.cancel();

    assert.equal(
        battle.state,
        BattleState.CANCELLED
    );

    assert.equal(
        battle.cancelReason,
        BattleCancelReasons.DEPOSIT_CANCELLED
    );

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.equal(
        result.players.find(
            player => player.userId === '1'
        ).deposited,
        true
    );

    assert.equal(
        result.players.find(
            player => player.userId === '2'
        ).deposited,
        false
    );

    console.log(
        'TEST 22 SUPERATO - Annullamento depositi'
    );
});

test('Scadenza pendente durante una disconnessione', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        // Il giocatore 1 si disconnette
        session.disconnectPlayer('1');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        // Recuperiamo la scadenza della riconnessione
        const deadline =
            session.reconnectionManager.getDeadline('1');

        // Superiamo la scadenza senza eseguire
        // automaticamente la callback del timer
        t.mock.timers.setTime(deadline + 100);

        // La scadenza non è ancora stata elaborata
        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            false
        );

        // Il giocatore 2 si disconnette
        const result = session.disconnectPlayer('2');

        // La battaglia deve terminare
        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        // Il giocatore 2 deve risultare vincitore
        assert.equal(battle.winnerId, '2');

        // Il giocatore 1 deve risultare sconfitto
        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        // La seconda disconnessione non deve essere elaborata
        assert.equal(
            battle.getPlayer('2').connected,
            true
        );

        assert.equal(
            result.winner.userId,
            '2'
        );

        // Tutti i timer devono essere eliminati
        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 23 SUPERATO - Scadenza pendente durante disconnessione'
        );

    } finally {

        session.stop();

    }

});


test('Resa prima della scadenza di riconnessione', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        session.disconnectPlayer('1');

        t.mock.timers.tick(30000);

        const result = session.surrender('2');

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '1');

        assert.equal(battle.loserId, '2');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(
            result.winner.userId,
            '1'
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 24 SUPERATO - Resa prima della scadenza'
        );

    } finally {

        session.stop();

    }

});


test('Resa dopo una scadenza pendente', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        session.disconnectPlayer('1');

        const deadline =
            session.reconnectionManager.getDeadline('1');

        t.mock.timers.setTime(deadline + 100);

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            false
        );

        const result = session.surrender('2');

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            result.winner.userId,
            '2'
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 25 SUPERATO - Precedenza della scadenza sulla resa'
        );

    } finally {

        session.stop();

    }

});

test('Resa di un giocatore disconnesso', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        session.disconnectPlayer('1');

        const deadline =
            session.reconnectionManager.getDeadline('1');

        assert.throws(

            () => session.surrender('1'),

            /Un giocatore disconnesso non può arrendersi/

        );

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            deadline
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        console.log(
            'TEST 26 SUPERATO - Resa del giocatore disconnesso vietata'
        );

    } finally {

        session.stop();

    }

});

test('Resa dopo doppia scadenza pendente', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.setTime(60100);

        const result = session.surrender('1');

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(
            battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(result.winner, null);

        assert.equal(result.loser, null);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 27 SUPERATO - Precedenza dell’annullamento sulla resa'
        );

    } finally {

        session.stop();

    }

});


function prepareDifferentBudgets(session, t) {

    for (let i = 0; i < 2; i++) {

        session.disconnectPlayer('1');

        t.mock.timers.tick(50000);

        session.reconnectPlayer('1');

    }

    assert.equal(
        session.battle.getPlayer('1').remainingReconnectionTime,
        20000
    );

    assert.equal(
        session.battle.getPlayer('2').remainingReconnectionTime,
        120000
    );

}


test('Timer con budget di riconnessione differenti', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        prepareDifferentBudgets(session, t);

        const result1 = session.disconnectPlayer('1');

        const result2 = session.disconnectPlayer('2');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            result1.reconnectionDuration,
            20000
        );

        assert.equal(
            result2.reconnectionDuration,
            60000
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime('1'),
            20000
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime('2'),
            60000
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            2
        );

        console.log(
            'TEST 28 SUPERATO - Timer con budget differenti'
        );

    } finally {

        session.stop();

    }

});

test('Scadenza anticipata con budget differenti', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        prepareDifferentBudgets(session, t);

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(20000);

        const player1 = battle.getPlayer('1');

        const player2 = battle.getPlayer('2');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            player1.remainingReconnectionTime,
            0
        );

        assert.equal(
            player1.reconnectionExpired,
            true
        );

        assert.equal(
            player2.reconnectionExpired,
            false
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            false
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer('2'),
            true
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime('2'),
            40000
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        console.log(
            'TEST 29 SUPERATO - Scadenza anticipata del budget'
        );

    } finally {

        session.stop();

    }

});


test('Vittoria dopo esaurimento del budget avversario', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        prepareDifferentBudgets(session, t);

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(20000);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(15000);

        const result = session.reconnectPlayer('2');

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            0
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            85000
        );

        assert.equal(
            result.elapsedReconnectionTime,
            35000
        );

        assert.equal(
            result.battleResult.winner.userId,
            '2'
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 30 SUPERATO - Vittoria dopo esaurimento budget'
        );

    } finally {

        session.stop();

    }

});


test('Annullamento con budget di riconnessione differenti', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        prepareDifferentBudgets(session, t);

        session.disconnectPlayer('1');

        session.disconnectPlayer('2');

        t.mock.timers.tick(20000);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(39999);

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        t.mock.timers.tick(1);

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(
            battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(battle.currentPlayerId, null);

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            0
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            60000
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            battle.getPlayer('2').reconnectionExpired,
            true
        );

        assert.equal(
            battle.finishedAt.getTime(),
            160000
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 31 SUPERATO - Annullamento con budget differenti'
        );

    } finally {

        session.stop();

    }

});


test('Protezione di una battaglia conclusa', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        session.disconnectPlayer('1');

        t.mock.timers.tick(60000);

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '2');
        assert.equal(battle.loserId, '1');

        // Tentativo di eseguire una mossa
        assert.throws(
            () => session.executeMove(
                '2',
                'attack2',
                battle.turnNumber
            ),
            /La battaglia non è in corso/
        );

        // Tentativo di resa
        assert.throws(
            () => session.surrender('2'),
            /Non è possibile arrendersi in questo momento/
        );

        // Tentativo di disconnessione
        assert.throws(
            () => session.disconnectPlayer('2'),
            /La battaglia non può essere sospesa/
        );

        // Tentativo di riconnessione
        assert.throws(
            () => session.reconnectPlayer('1'),
            /La battaglia non è sospesa/
        );

        // Tentativo di annullamento
        assert.throws(
            () => battle.cancel(),
            /La battaglia non può essere annullata/
        );

        // Tentativo di riavviare la battaglia
        assert.throws(
            () => session.start(),
            /Il lancio della moneta non è consentito/
        );

        // Il risultato deve rimanere invariato
        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(battle.winnerId, '2');
        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        console.log(
            'TEST 32 SUPERATO - Protezione battaglia conclusa'
        );

    } finally {

        session.stop();

    }

});


test('Protezione di una battaglia annullata', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        session.disconnectPlayer('1');
        session.disconnectPlayer('2');

        t.mock.timers.tick(60000);

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        // Tentativo di eseguire una mossa
        assert.throws(
            () => session.executeMove(
                '1',
                'attack1',
                battle.turnNumber
            ),
            /La battaglia non è in corso/
        );

        // Tentativo di resa
        assert.throws(
            () => session.surrender('1'),
            /Non è possibile arrendersi in questo momento/
        );

        // Tentativo di disconnessione
        assert.throws(
            () => session.disconnectPlayer('1'),
            /La battaglia non può essere sospesa/
        );

        // Tentativo di riconnessione
        assert.throws(
            () => session.reconnectPlayer('1'),
            /La battaglia non è sospesa/
        );

        // Tentativo di annullare nuovamente
        assert.throws(
            () => battle.cancel(
                BattleCancelReasons.DOUBLE_DISCONNECTION
            ),
            /La battaglia non può essere annullata/
        );

        // Tentativo di riavviare la battaglia
        assert.throws(
            () => session.start(),
            /Il lancio della moneta non è consentito/
        );

        // Verifica dello stato finale
        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(
            battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(battle.winnerId, null);
        assert.equal(battle.loserId, null);
        assert.equal(battle.currentPlayerId, null);

        console.log(
            'TEST 33 SUPERATO - Protezione battaglia annullata'
        );

    } finally {

        session.stop();

    }

});


test('Timeout tardivi dopo la conclusione', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        const turnNumber = battle.turnNumber;

        session.disconnectPlayer('1');

        t.mock.timers.tick(60000);

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        const originalResult = battle.getResult();

        const originalBudget =
            battle.getPlayer('1').remainingReconnectionTime;

        // Simuliamo una vecchia callback del turno
        const turnResult =
            session.handleTimeout(turnNumber);

        assert.equal(turnResult, null);

        // Simuliamo una vecchia callback di riconnessione
        const reconnectionResult =
            session.handleDisconnectionTimeout(
                '1',
                60000
            );

        assert.equal(reconnectionResult, null);

        // Verifichiamo che il risultato non sia cambiato
        assert.deepEqual(
            battle.getResult(),
            originalResult
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            originalBudget
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 34 SUPERATO - Timeout tardivi ignorati'
        );

    } finally {

        session.stop();

    }

});

test('Timeout tardivi dopo annullamento', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const session = createSession();
    const battle = session.battle;

    try {

        const turnNumber = battle.turnNumber;

        session.disconnectPlayer('1');
        session.disconnectPlayer('2');

        t.mock.timers.tick(60000);

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        const originalResult =
            battle.getCancellationResult();

        const originalBudget1 =
            battle.getPlayer('1').remainingReconnectionTime;

        const originalBudget2 =
            battle.getPlayer('2').remainingReconnectionTime;

        assert.equal(
            session.handleTimeout(turnNumber),
            null
        );

        assert.equal(
            session.handleDisconnectionTimeout('1', 60000),
            null
        );

        assert.equal(
            session.handleDisconnectionTimeout('2', 60000),
            null
        );

        // Simuliamo il trascorrere di altri cinque minuti
        t.mock.timers.tick(300000);

        assert.deepEqual(
            battle.getCancellationResult(),
            originalResult
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            originalBudget1
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            originalBudget2
        );

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(battle.winnerId, null);
        assert.equal(battle.loserId, null);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        console.log(
            'TEST 35 SUPERATO - Annullamento protetto'
        );

    } finally {

        session.stop();

    }

});


function createIndependentSession(userId1, userId2) {

    const battle = new Battle(
        createPlayer(userId1),
        createPlayer(userId2)
    );

    battle.confirmDeposit(userId1);

    battle.confirmDeposit(userId2);

    const session = new BattleSession(battle);

    session.start();

    return session;
}


test('Indipendenza delle istanze delle battaglie', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const sessionA = createIndependentSession('1', '2');

    const sessionB = createIndependentSession('3', '4');

    try {

        assert.notEqual(
            sessionA.battle.id,
            sessionB.battle.id
        );

        assert.notEqual(
            sessionA.battle,
            sessionB.battle
        );

        assert.notEqual(
            sessionA.engine,
            sessionB.engine
        );

        assert.notEqual(
            sessionA.turnManager,
            sessionB.turnManager
        );

        assert.notEqual(
            sessionA.reconnectionManager,
            sessionB.reconnectionManager
        );

        assert.notEqual(
            sessionA.reconnectionManager.timers,
            sessionB.reconnectionManager.timers
        );

        assert.equal(
            sessionA.battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            sessionB.battle.state,
            BattleState.IN_PROGRESS
        );

        console.log(
            'TEST 36 SUPERATO - Indipendenza delle istanze'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});


test('Sospensione indipendente delle battaglie', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const sessionA = createIndependentSession('1', '2');

    const sessionB = createIndependentSession('3', '4');

    try {

        const firstPlayerB =
            sessionB.battle.currentPlayerId;

        t.mock.timers.tick(10000);

        sessionA.disconnectPlayer('1');

        assert.equal(
            sessionA.battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            sessionB.battle.state,
            BattleState.IN_PROGRESS
        );

        t.mock.timers.tick(10000);

        assert.equal(
            sessionA.getRemainingTime(),
            20000
        );

        assert.equal(
            sessionB.getRemainingTime(),
            10000
        );

        assert.equal(
            sessionA.turnManager.isPaused(),
            true
        );

        assert.equal(
            sessionB.turnManager.isRunning(),
            true
        );

        t.mock.timers.tick(10000);

        assert.equal(
            sessionA.battle.turnNumber,
            1
        );

        assert.equal(
            sessionB.battle.turnNumber,
            2
        );

        assert.notEqual(
            sessionB.battle.currentPlayerId,
            firstPlayerB
        );

        assert.equal(
            sessionB.battle
                .getPlayer(firstPlayerB)
                .consecutiveTimeouts,
            1
        );

        assert.equal(
            sessionA.getRemainingTime(),
            20000
        );

        console.log(
            'TEST 37 SUPERATO - Sospensione indipendente'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});


test('Indipendenza dei timer di riconnessione', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const sessionA = createIndependentSession('1', '2');

    const sessionB = createIndependentSession('3', '4');

    try {

        sessionA.disconnectPlayer('1');

        t.mock.timers.tick(20000);

        sessionB.disconnectPlayer('3');

        assert.equal(
            sessionA.reconnectionManager.getDeadline('1'),
            60000
        );

        assert.equal(
            sessionB.reconnectionManager.getDeadline('3'),
            80000
        );

        t.mock.timers.tick(20000);

        sessionA.reconnectPlayer('1');

        assert.equal(
            sessionA.battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            sessionB.battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            sessionA.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            sessionB.reconnectionManager.timers.size,
            1
        );

        assert.equal(
            sessionB.reconnectionManager.getRemainingTime('3'),
            40000
        );

        assert.equal(
            sessionA.battle
                .getPlayer('1')
                .remainingReconnectionTime,
            80000
        );

        // Raggiungiamo i 70 secondi
        t.mock.timers.tick(30000);

        // Raggiungiamo gli 80 secondi
        t.mock.timers.tick(10000);

        assert.equal(
            sessionB.battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            sessionB.battle.winnerId,
            '4'
        );

        assert.equal(
            sessionB.battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            sessionA.battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            sessionA.turnManager.isRunning(),
            true
        );

        console.log(
            'TEST 38 SUPERATO - Timer di riconnessione indipendenti'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});


test('Annullamento indipendente delle battaglie', t => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const sessionA = createIndependentSession('1', '2');

    const sessionB = createIndependentSession('3', '4');

    try {

        sessionA.disconnectPlayer('1');

        sessionA.disconnectPlayer('2');

        t.mock.timers.tick(30000);

        assert.equal(
            sessionB.battle.turnNumber,
            2
        );

        t.mock.timers.tick(30000);

        assert.equal(
            sessionA.battle.state,
            BattleState.CANCELLED
        );

        assert.equal(
            sessionA.battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(
            sessionA.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            sessionA.turnManager.isRunning(),
            false
        );

        assert.equal(
            sessionA.turnManager.isPaused(),
            false
        );

        assert.equal(
            sessionB.battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            sessionB.battle.turnNumber,
            3
        );

        assert.equal(
            sessionB.turnManager.isRunning(),
            true
        );

        // Verifichiamo che il combattimento B
        // possa continuare normalmente

        const currentPlayer =
            sessionB.battle.getCurrentPlayer();

        const opponent =
            sessionB.battle.getOpponent(
                currentPlayer.userId
            );

        const previousHp = opponent.card.hp;

        sessionB.executeMove(
            currentPlayer.userId,
            `attack${currentPlayer.userId}`,
            sessionB.battle.turnNumber
        );

        assert.ok(
            opponent.card.hp < previousHp
        );

        assert.equal(
            sessionB.battle.turnNumber,
            4
        );

        assert.equal(
            sessionA.battle.state,
            BattleState.CANCELLED
        );

        console.log(
            'TEST 39 SUPERATO - Annullamento indipendente'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});