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


// TEST 1 - Cambio turno prima dell'inizio

assert.throws(
    () => battle.nextTurn(),
    /La battaglia non è in corso/
);

assert.equal(battle.isPlayerTurn('1'), false);

console.log('TEST 1 SUPERATO - Battaglia non iniziata');


// Preparazione della battaglia

battle.confirmDeposit('1');
battle.confirmDeposit('2');

battle.tossCoin();

const firstPlayer = battle.getCurrentPlayer();

const opponent = battle.getOpponent(
    firstPlayer.userId
);


// TEST 2 - Identificazione giocatore corrente

assert.equal(
    battle.isPlayerTurn(firstPlayer.userId),
    true
);

assert.equal(
    battle.isPlayerTurn(opponent.userId),
    false
);

console.log('TEST 2 SUPERATO - Giocatore corrente');


// TEST 3 - Primo cambio di turno

const result = battle.nextTurn();

assert.equal(
    battle.currentPlayerId,
    opponent.userId
);

assert.equal(battle.turnNumber, 2);

assert.equal(result.username, opponent.username);
assert.equal(result.turnNumber, 2);

console.log('TEST 3 SUPERATO - Cambio turno');


// TEST 4 - Secondo cambio di turno

battle.nextTurn();

assert.equal(
    battle.currentPlayerId,
    firstPlayer.userId
);

assert.equal(battle.turnNumber, 3);

assert.equal(
    battle.firstPlayerId,
    firstPlayer.userId
);

console.log('TEST 4 SUPERATO - Alternanza');


// TEST 5 - Applicazione blocco mossa comune

opponent.card.commonMoveBlockedTurns = 1;

battle.nextTurn();

assert.equal(
    battle.currentPlayerId,
    opponent.userId
);

assert.equal(
    opponent.card.commonMoveBlockedTurns,
    1
);

console.log('TEST 5 SUPERATO - Blocco mantenuto');


// TEST 6 - Scadenza del blocco

battle.nextTurn();

assert.equal(
    opponent.card.commonMoveBlockedTurns,
    0
);

assert.equal(
    battle.currentPlayerId,
    firstPlayer.userId
);

console.log('TEST 6 SUPERATO - Blocco scaduto');


// TEST 7 - Cambio turno dopo una sconfitta

opponent.card.takeDamage(999);

const previousTurn = battle.turnNumber;

assert.throws(
    () => battle.nextTurn(),
    /Il combattimento è terminato/
);

assert.equal(battle.turnNumber, previousTurn);

console.log('TEST 7 SUPERATO - Carta sconfitta');


// TEST 8 - Partita sospesa

battle.state = BattleState.PAUSED;

assert.equal(
    battle.isPlayerTurn(firstPlayer.userId),
    false
);

assert.throws(
    () => battle.nextTurn(),
    /La battaglia non è in corso/
);

console.log('TEST 8 SUPERATO - Partita sospesa');


console.log('\nTUTTI I TEST SUPERATI');