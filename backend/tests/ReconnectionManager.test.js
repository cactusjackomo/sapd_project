import assert from 'node:assert/strict';

import { test } from 'node:test';

import ReconnectionManager from '../battle/ReconnectionManager.js';

import { BattleConfig } from '../constants/BattleConstants.js';


test('ReconnectionManager', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager(1000);

    const expiredPlayers = [];

    const onTimeout = (userId) => {

        expiredPlayers.push(userId);
    };


    try {

        // TEST 1 - Inizializzazione

        const defaultManager = new ReconnectionManager();

        assert.equal(
            defaultManager.duration,
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(manager.timers.size, 0);

        console.log('TEST 1 SUPERATO - Inizializzazione');


        // TEST 2 - Avvio timer

        const deadline = manager.start('1', onTimeout);

        assert.equal(manager.hasActiveTimer('1'), true);

        assert.equal(manager.getDeadline('1'), deadline);

        assert.equal(manager.getRemainingTime('1'), 1000);

        console.log('TEST 2 SUPERATO - Avvio timer');


        // TEST 3 - Disconnessione duplicata

        t.mock.timers.tick(200);

        const duplicateDeadline = manager.start(
            '1',
            onTimeout
        );

        assert.equal(duplicateDeadline, deadline);

        assert.equal(manager.timers.size, 1);

        assert.equal(manager.getRemainingTime('1'), 800);

        console.log('TEST 3 SUPERATO - Timer non riavviato');


        // TEST 4 - Riconnessione prima della scadenza

        assert.equal(manager.stop('1'), true);

        assert.equal(manager.hasActiveTimer('1'), false);

        t.mock.timers.tick(1000);

        assert.equal(expiredPlayers.length, 0);

        console.log('TEST 4 SUPERATO - Riconnessione');


        // TEST 5 - Scadenza del timer

        manager.start('1', onTimeout);

        t.mock.timers.tick(1000);

        assert.deepEqual(expiredPlayers, ['1']);

        assert.equal(manager.hasActiveTimer('1'), false);

        assert.equal(manager.getDeadline('1'), null);

        console.log('TEST 5 SUPERATO - Scadenza timer');


        // TEST 6 - Timer indipendenti

        expiredPlayers.length = 0;

        manager.start('1', onTimeout);

        t.mock.timers.tick(300);

        manager.start('2', onTimeout);

        assert.equal(manager.timers.size, 2);

        assert.equal(manager.getRemainingTime('1'), 700);

        assert.equal(manager.getRemainingTime('2'), 1000);

        manager.stop('1');

        t.mock.timers.tick(1000);

        assert.deepEqual(expiredPlayers, ['2']);

        assert.equal(manager.timers.size, 0);

        console.log('TEST 6 SUPERATO - Timer indipendenti');


        // TEST 7 - Arresto di tutti i timer

        expiredPlayers.length = 0;

        manager.start('1', onTimeout);

        manager.start('2', onTimeout);

        manager.stopAll();

        t.mock.timers.tick(1000);

        assert.equal(manager.timers.size, 0);

        assert.equal(expiredPlayers.length, 0);

        console.log('TEST 7 SUPERATO - Arresto globale');


        // TEST 8 - Validazione dei parametri

        assert.throws(
            () => new ReconnectionManager(-100),
            /Durata della riconnessione non valida/
        );

        assert.throws(
            () => manager.start(null, onTimeout),
            /Identificativo del giocatore mancante/
        );

        assert.throws(
            () => manager.start('1', null),
            /Callback della riconnessione non valida/
        );

        console.log('TEST 8 SUPERATO - Validazione');


        // TEST 9 - Normalizzazione identificativo

        manager.start(1, onTimeout);

        assert.equal(manager.hasActiveTimer('1'), true);

        assert.equal(manager.stop('1'), true);

        assert.equal(manager.hasActiveTimer(1), false);

        console.log('TEST 9 SUPERATO - Identificativo');


        // TEST 10 - Controllo scadenza effettiva

        manager.start('1', onTimeout);

        assert.equal(manager.isExpired('1'), false);

        const deadlineToCheck = manager.getDeadline('1');

        t.mock.timers.setTime(deadlineToCheck);

        assert.equal(manager.isExpired('1'), true);

        assert.equal(manager.getRemainingTime('1'), 0);

        assert.equal(manager.hasActiveTimer('1'), true);

        manager.stop('1');

        console.log('TEST 10 SUPERATO - Scadenza effettiva');


        console.log('\nTUTTI I TEST SUPERATI');

    } finally {

        manager.stopAll();
    }
});