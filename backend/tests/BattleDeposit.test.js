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


// TEST 1 - Nessun deposito

assert.equal(battle.areBothDeposited(), false);

assert.equal(
    battle.state,
    BattleState.WAITING_FOR_DEPOSITS
);

console.log('TEST 1 SUPERATO - Nessun deposito');


// TEST 2 - Primo deposito

battle.confirmDeposit('1');

assert.equal(battle.getPlayer('1').deposited, true);
assert.equal(battle.getPlayer('2').deposited, false);

assert.equal(battle.areBothDeposited(), false);

assert.equal(
    battle.state,
    BattleState.WAITING_FOR_DEPOSITS
);

console.log('TEST 2 SUPERATO - Primo deposito');


// TEST 3 - Secondo deposito

battle.confirmDeposit('2');

assert.equal(battle.getPlayer('2').deposited, true);

assert.equal(battle.areBothDeposited(), true);

assert.equal(
    battle.state,
    BattleState.COIN_TOSS
);

console.log('TEST 3 SUPERATO - Secondo deposito');


// TEST 4 - Conferma duplicata

battle.confirmDeposit('2');

assert.equal(
    battle.state,
    BattleState.COIN_TOSS
);

console.log('TEST 4 SUPERATO - Conferma duplicata');


// TEST 5 - Giocatore inesistente

assert.throws(
    () => battle.confirmDeposit('999'),
    /Giocatore non presente nella battaglia/
);

console.log('TEST 5 SUPERATO - Giocatore inesistente');


// TEST 6 - Annullamento

const cancelledBattle = new Battle(player1, player2);

cancelledBattle.cancel();

assert.equal(
    cancelledBattle.state,
    BattleState.CANCELLED
);

assert.ok(cancelledBattle.finishedAt instanceof Date);

console.log('TEST 6 SUPERATO - Annullamento');


// TEST 7 - Deposito dopo annullamento

assert.throws(
    () => cancelledBattle.confirmDeposit('1'),
    /La battaglia non è in attesa dei depositi/
);

console.log('TEST 7 SUPERATO - Deposito dopo annullamento');


// TEST 8 - Annullamento non consentito

assert.throws(
    () => battle.cancel(),
    /La battaglia non può essere annullata/
);

console.log('TEST 8 SUPERATO - Annullamento non consentito');


console.log('\nTUTTI I TEST SUPERATI');