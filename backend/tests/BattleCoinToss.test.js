import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';

import { BattleState } from '../battle/BattleState.js';
import { CardTypes } from '../constants/CardTypes.js';

const player1 = {

    userId: '1',
    username: 'Claudio',
    walletAddress: 'wallet1',
    tokenId: '15',

    card: {
        _id: 'card1',
        nome: 'Angelo',
        tipo: CardTypes.MENSA,
        hp: 100,
        mossaPersonalizzata: {},
        mossaComune: {}
    }
};

const player2 = {

    userId: '2',
    username: 'Mario',
    walletAddress: 'wallet2',
    tokenId: '28',

    card: {
        _id: 'card2',
        nome: 'Toty',
        tipo: CardTypes.CREATORI,
        hp: 120,
        mossaPersonalizzata: {},
        mossaComune: {}
    }
};

const battle = new Battle(player1, player2);


// TEST 1 - Lancio senza depositi

assert.throws(
    () => battle.tossCoin(),
    /Il lancio della moneta non è consentito/
);

console.log('TEST 1 SUPERATO - Lancio senza depositi');


// TEST 2 - Lancio con un solo deposito

battle.confirmDeposit('1');

assert.throws(
    () => battle.tossCoin(),
    /Il lancio della moneta non è consentito/
);

console.log('TEST 2 SUPERATO - Deposito incompleto');


// TEST 3 - Lancio consentito

battle.confirmDeposit('2');

assert.equal(
    battle.state,
    BattleState.COIN_TOSS
);

const result = battle.tossCoin();

assert.ok(
    ['1', '2'].includes(result.firstPlayerId)
);

console.log('TEST 3 SUPERATO - Lancio della moneta');

console.log('Primo giocatore:', result.username);


// TEST 4 - Inizializzazione del combattimento

assert.equal(
    battle.state,
    BattleState.IN_PROGRESS
);

assert.equal(battle.turnNumber, 1);

assert.equal(
    battle.firstPlayerId,
    result.firstPlayerId
);

assert.equal(
    battle.currentPlayerId,
    result.firstPlayerId
);

console.log('TEST 4 SUPERATO - Inizio combattimento');


// TEST 5 - Recupero del giocatore corrente

assert.equal(
    battle.getCurrentPlayer().userId,
    result.firstPlayerId
);

assert.equal(
    battle.getCurrentPlayer().username,
    result.username
);

console.log('TEST 5 SUPERATO - Giocatore corrente');


// TEST 6 - Secondo lancio non consentito

assert.throws(
    () => battle.tossCoin(),
    /Il lancio della moneta non è consentito/
);

assert.equal(
    battle.currentPlayerId,
    result.firstPlayerId
);

console.log('TEST 6 SUPERATO - Lancio unico');


console.log('\nTUTTI I TEST SUPERATI');