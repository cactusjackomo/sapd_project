import assert from 'node:assert/strict';

import { setTimeout as sleep } from 'node:timers/promises';

import TurnManager from '../battle/TurnManager.js';

import { BattleConfig } from '../constants/BattleConstants.js';


// TEST 1 - Durata predefinita

const defaultManager = new TurnManager();

assert.equal(
    defaultManager.duration,
    BattleConfig.TURN_DURATION_MS
);

assert.equal(defaultManager.isRunning(), false);

assert.equal(defaultManager.getRemainingTime(), 0);

console.log('TEST 1 SUPERATO - Inizializzazione');


// TEST 2 - Avvio del timer

const manager = new TurnManager(500);

let timeoutCount = 0;

manager.start(() => {

    timeoutCount++;
});

assert.equal(manager.isRunning(), true);

assert.ok(manager.getRemainingTime() > 0);

assert.ok(manager.getRemainingTime() <= 500);

console.log('TEST 2 SUPERATO - Avvio timer');


// TEST 3 - Scadenza del timer

await sleep(700);

assert.equal(timeoutCount, 1);

assert.equal(manager.isRunning(), false);

assert.equal(manager.getRemainingTime(), 0);

console.log('TEST 3 SUPERATO - Scadenza timer');


// TEST 4 - Interruzione del timer

timeoutCount = 0;

manager.start(() => {

    timeoutCount++;
});

manager.stop();

await sleep(700);

assert.equal(timeoutCount, 0);

assert.equal(manager.isRunning(), false);

console.log('TEST 4 SUPERATO - Interruzione timer');


// TEST 5 - Riavvio del timer

let firstCallback = false;

let secondCallback = false;

manager.start(() => {

    firstCallback = true;
});

manager.start(() => {

    secondCallback = true;
});

await sleep(700);

assert.equal(firstCallback, false);

assert.equal(secondCallback, true);

console.log('TEST 5 SUPERATO - Riavvio timer');


// TEST 6 - Durata non valida

assert.throws(
    () => new TurnManager(-100),
    /Durata del turno non valida/
);

console.log('TEST 6 SUPERATO - Validazione durata');


// TEST 7 - Callback non valida

assert.throws(
    () => manager.start(null),
    /Callback del timeout non valida/
);

console.log('TEST 7 SUPERATO - Validazione callback');


// TEST 8 - Indipendenza dei timer

const manager1 = new TurnManager(200);

const manager2 = new TurnManager(200);

let firstExpired = false;

let secondExpired = false;

manager1.start(() => {

    firstExpired = true;
});

manager2.start(() => {

    secondExpired = true;
});

manager1.stop();

await sleep(400);

assert.equal(firstExpired, false);

assert.equal(secondExpired, true);

console.log('TEST 8 SUPERATO - Indipendenza timer');


console.log('\nTUTTI I TEST SUPERATI');