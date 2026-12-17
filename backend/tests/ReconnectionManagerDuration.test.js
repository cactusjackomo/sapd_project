import assert from 'node:assert/strict';

import { test } from 'node:test';

import ReconnectionManager from '../battle/ReconnectionManager.js';

test('Durata predefinita', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager();

    try {

        manager.start('1', () => {});

        assert.equal(
            manager.getDuration('1'),
            60000
        );

        assert.equal(
            manager.getRemainingTime('1'),
            60000
        );

        assert.equal(
            manager.getDeadline('1'),
            60000
        );

        console.log(
            'TEST 1 SUPERATO - Durata predefinita'
        );

    } finally {

        manager.stopAll();
    }
});

test('Durata personalizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager();

    const expiredPlayers = [];

    try {

        manager.start(
            '1',
            userId => expiredPlayers.push(userId),
            35000
        );

        assert.equal(
            manager.getDuration('1'),
            35000
        );

        assert.equal(
            manager.getRemainingTime('1'),
            35000
        );

        t.mock.timers.tick(34999);

        assert.equal(
            manager.getRemainingTime('1'),
            1
        );

        assert.equal(expiredPlayers.length, 0);

        t.mock.timers.tick(1);

        assert.deepEqual(expiredPlayers, ['1']);

        assert.equal(
            manager.hasActiveTimer('1'),
            false
        );

        console.log(
            'TEST 2 SUPERATO - Durata personalizzata'
        );

    } finally {

        manager.stopAll();
    }
});

test('Durate indipendenti', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager();

    const expiredPlayers = [];

    const onTimeout = userId => {

        expiredPlayers.push(userId);
    };

    try {

        manager.start('1', onTimeout, 20000);

        manager.start('2', onTimeout, 60000);

        assert.equal(
            manager.getDuration('1'),
            20000
        );

        assert.equal(
            manager.getDuration('2'),
            60000
        );

        t.mock.timers.tick(20000);

        assert.deepEqual(expiredPlayers, ['1']);

        assert.equal(
            manager.hasActiveTimer('2'),
            true
        );

        assert.equal(
            manager.getRemainingTime('2'),
            40000
        );

        t.mock.timers.tick(40000);

        assert.deepEqual(
            expiredPlayers,
            ['1', '2']
        );

        assert.equal(manager.timers.size, 0);

        console.log(
            'TEST 3 SUPERATO - Durate indipendenti'
        );

    } finally {

        manager.stopAll();
    }
});

test('Protezione timer duplicato', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager();

    try {

        const originalDeadline = manager.start(
            '1',
            () => {},
            20000
        );

        t.mock.timers.tick(5000);

        const duplicateDeadline = manager.start(
            '1',
            () => {},
            60000
        );

        assert.equal(
            duplicateDeadline,
            originalDeadline
        );

        assert.equal(
            manager.getDuration('1'),
            20000
        );

        assert.equal(
            manager.getRemainingTime('1'),
            15000
        );

        assert.equal(manager.timers.size, 1);

        console.log(
            'TEST 4 SUPERATO - Protezione timer duplicato'
        );

    } finally {

        manager.stopAll();
    }
});

test('Calcolo tempo consumato', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager();

    try {

        manager.start('1', () => {}, 35000);

        t.mock.timers.tick(12000);

        const initialDuration =
            manager.getDuration('1');

        const remainingTime =
            manager.getRemainingTime('1');

        const elapsedTime =
            initialDuration - remainingTime;

        assert.equal(initialDuration, 35000);

        assert.equal(remainingTime, 23000);

        assert.equal(elapsedTime, 12000);

        console.log(
            'TEST 5 SUPERATO - Calcolo tempo consumato'
        );

    } finally {

        manager.stopAll();
    }
});

test('Validazione durata personalizzata', () => {

    const manager = new ReconnectionManager();

    const invalidDurations = [
        0,
        -1000,
        10.5,
        60001,
        '35000',
        NaN,
        Infinity,
        null
    ];

    try {

        for (const duration of invalidDurations) {

            assert.throws(

                () => manager.start(
                    '1',
                    () => {},
                    duration
                ),

                /Durata del timer di riconnessione non valida/

            );
        }

        assert.equal(manager.timers.size, 0);

        console.log(
            'TEST 6 SUPERATO - Validazione durata'
        );

    } finally {

        manager.stopAll();
    }
});

test('Eliminazione informazioni timer', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new ReconnectionManager();

    try {

        manager.start('1', () => {}, 15000);

        assert.equal(
            manager.getDuration('1'),
            15000
        );

        manager.stop('1');

        assert.equal(
            manager.getDuration('1'),
            null
        );

        assert.equal(
            manager.getDeadline('1'),
            null
        );

        assert.equal(
            manager.getRemainingTime('1'),
            0
        );

        console.log(
            'TEST 7 SUPERATO - Eliminazione timer'
        );

    } finally {

        manager.stopAll();
    }
});