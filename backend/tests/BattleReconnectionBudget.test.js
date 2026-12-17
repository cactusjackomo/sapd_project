import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';

import { CardTypes } from '../constants/CardTypes.js';

import { BattleConfig } from '../constants/BattleConstants.js';

import {
    MoveCategories,
    MoveTypes
} from '../constants/MoveConstants.js';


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


const battle = new Battle(

    createPlayer('1'),

    createPlayer('2')

);

battle.confirmDeposit('1');

battle.confirmDeposit('2');

battle.tossCoin();


const player = battle.getPlayer('1');

const opponent = battle.getPlayer('2');

assert.equal(

    player.remainingReconnectionTime,

    BattleConfig.TOTAL_RECONNECTION_TIME_MS

);

assert.equal(
    opponent.remainingReconnectionTime,
    120000
);

assert.equal(player.reconnectionExpired, false);

assert.equal(opponent.reconnectionExpired, false);

console.log('TEST 1 SUPERATO - Budget iniziale');

assert.equal(
    battle.getReconnectionDuration('1'),
    60000
);

assert.equal(
    battle.getReconnectionDuration('2'),
    60000
);

console.log('TEST 2 SUPERATO - Durata massima');

const remainingTime = battle.consumeReconnectionTime(
    '1',
    25000
);

assert.equal(remainingTime, 95000);

assert.equal(
    player.remainingReconnectionTime,
    95000
);

assert.equal(
    battle.getReconnectionDuration('1'),
    60000
);

console.log('TEST 3 SUPERATO - Consumo del budget');

assert.equal(
    opponent.remainingReconnectionTime,
    120000
);

assert.equal(
    battle.getReconnectionDuration('2'),
    60000
);

console.log('TEST 4 SUPERATO - Budget indipendenti');

battle.consumeReconnectionTime('1', 40000);

assert.equal(
    player.remainingReconnectionTime,
    55000
);

assert.equal(
    battle.getReconnectionDuration('1'),
    55000
);

console.log('TEST 5 SUPERATO - Durata ridotta');

battle.consumeReconnectionTime('1', 35000);

assert.equal(
    player.remainingReconnectionTime,
    20000
);

battle.consumeReconnectionTime('1', 15000);

assert.equal(
    player.remainingReconnectionTime,
    5000
);

assert.equal(
    battle.getReconnectionDuration('1'),
    5000
);

console.log('TEST 6 SUPERATO - Consumi multipli');

battle.consumeReconnectionTime('1', 5000);

assert.equal(
    player.remainingReconnectionTime,
    0
);

assert.equal(
    battle.getReconnectionDuration('1'),
    0
);

console.log('TEST 7 SUPERATO - Budget esaurito');

battle.consumeReconnectionTime('1', 10000);

assert.equal(
    player.remainingReconnectionTime,
    0
);

console.log('TEST 8 SUPERATO - Limite inferiore');

assert.throws(

    () => battle.consumeReconnectionTime('2', -1000),

    /Tempo di riconnessione non valido/

);

assert.throws(

    () => battle.consumeReconnectionTime('2', 10.5),

    /Tempo di riconnessione non valido/

);

assert.throws(

    () => battle.consumeReconnectionTime('2', '1000'),

    /Tempo di riconnessione non valido/

);

assert.throws(

    () => battle.getReconnectionDuration('999'),

    /Giocatore non presente nella battaglia/

);

assert.equal(
    opponent.remainingReconnectionTime,
    120000
);

console.log('TEST 9 SUPERATO - Validazione');

battle.consumeReconnectionTime('2', 60000);

opponent.reconnectionExpired = true;

assert.equal(
    opponent.remainingReconnectionTime,
    60000
);

assert.equal(
    battle.getReconnectionDuration('2'),
    0
);

console.log('TEST 10 SUPERATO - Riconnessione scaduta');

const newBattle = new Battle(

    createPlayer('1'),

    createPlayer('2')

);

assert.equal(
    newBattle.getPlayer('1').remainingReconnectionTime,
    120000
);

assert.equal(
    newBattle.getPlayer('2').remainingReconnectionTime,
    120000
);

assert.equal(
    newBattle.getPlayer('1').reconnectionExpired,
    false
);

assert.equal(
    newBattle.getPlayer('2').reconnectionExpired,
    false
);

console.log('TEST 11 SUPERATO - Nuova partita');

console.log('\nTUTTI I TEST SUPERATI');