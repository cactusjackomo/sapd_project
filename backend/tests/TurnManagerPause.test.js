import assert from 'node:assert/strict';

import { setTimeout as sleep } from 'node:timers/promises';

import TurnManager from '../battle/TurnManager.js';


const manager = new TurnManager(1000);

let timeoutCount = 0;


try {

    // TEST 1 - Sospensione senza timer attivo

    assert.throws(
        () => manager.pause(),
        /Nessun timer attivo/
    );

    console.log('TEST 1 SUPERATO - Timer inattivo');


    // TEST 2 - Sospensione del timer

    manager.start(() => {

        timeoutCount++;
    });

    await sleep(200);

    const remainingTime = manager.pause();

    assert.equal(manager.isRunning(), false);

    assert.equal(manager.isPaused(), true);

    assert.ok(remainingTime > 0);

    assert.ok(remainingTime < 1000);

    console.log('TEST 2 SUPERATO - Sospensione');


    // TEST 3 - Conservazione del tempo residuo

    await sleep(1200);

    assert.equal(
        manager.getRemainingTime(),
        remainingTime
    );

    assert.equal(timeoutCount, 0);

    console.log('TEST 3 SUPERATO - Tempo conservato');


    // TEST 4 - Ripresa del timer

    manager.resume();

    assert.equal(manager.isRunning(), true);

    assert.equal(manager.isPaused(), false);

    assert.ok(
        manager.getRemainingTime() <= remainingTime
    );

    console.log('TEST 4 SUPERATO - Ripresa');


    // TEST 5 - Scadenza dopo la ripresa

    await sleep(remainingTime + 200);

    assert.equal(timeoutCount, 1);

    assert.equal(manager.isRunning(), false);

    assert.equal(manager.isPaused(), false);

    assert.equal(manager.getRemainingTime(), 0);

    console.log('TEST 5 SUPERATO - Scadenza');


    // TEST 6 - Ripresa senza sospensione

    assert.throws(
        () => manager.resume(),
        /Nessun timer sospeso/
    );

    console.log('TEST 6 SUPERATO - Ripresa non valida');


    // TEST 7 - Arresto definitivo durante la sospensione

    manager.start(() => {

        timeoutCount++;
    });

    manager.pause();

    manager.stop();

    assert.equal(manager.isRunning(), false);

    assert.equal(manager.isPaused(), false);

    assert.equal(manager.getRemainingTime(), 0);

    assert.equal(manager.onTimeout, null);

    console.log('TEST 7 SUPERATO - Arresto definitivo');


    // TEST 8 - Nuovo turno dopo una sospensione

    manager.start(() => {

        timeoutCount++;
    });

    manager.pause();

    manager.start(() => {

        timeoutCount++;
    });

    assert.equal(manager.isRunning(), true);

    assert.equal(manager.isPaused(), false);

    assert.equal(
        manager.deadline - manager.startedAt,
        1000
    );

    console.log('TEST 8 SUPERATO - Nuovo turno');


    console.log('\nTUTTI I TEST SUPERATI');

} finally {

    manager.stop();
}