import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';
import BattleCard from '../battle/BattleCard.js';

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


// TEST 1 - Inizializzazione

assert.ok(battle.id);

assert.equal(
    battle.state,
    BattleState.WAITING_FOR_DEPOSITS
);

assert.equal(battle.players.length, 2);
assert.equal(battle.turnNumber, 0);
assert.equal(battle.winnerId, null);

console.log('TEST 1 SUPERATO - Inizializzazione');


// TEST 2 - Creazione delle BattleCard

assert.ok(battle.players[0].card instanceof BattleCard);
assert.ok(battle.players[1].card instanceof BattleCard);

assert.equal(battle.players[0].card.hp, 100);
assert.equal(battle.players[1].card.hp, 120);

console.log('TEST 2 SUPERATO - BattleCard');


// TEST 3 - Recupero del giocatore

const player = battle.getPlayer('1');

assert.equal(player.username, 'Claudio');

console.log('TEST 3 SUPERATO - Recupero giocatore');


// TEST 4 - Recupero avversario

const opponent = battle.getOpponent('1');

assert.equal(opponent.username, 'Mario');

console.log('TEST 4 SUPERATO - Recupero avversario');


// TEST 5 - Stato iniziale dei giocatori

assert.equal(player.deposited, false);
assert.equal(player.consecutiveTimeouts, 0);

assert.equal(battle.getCurrentPlayer(), null);

console.log('TEST 5 SUPERATO - Stato iniziale');


// TEST 6 - Giocatore inesistente

assert.throws(
    () => battle.getPlayer('999'),
    /Giocatore non presente nella battaglia/
);

console.log('TEST 6 SUPERATO - Giocatore inesistente');


// TEST 7 - Partita contro se stessi

assert.throws(
    () => new Battle(player1, player1),
    /Un giocatore non può sfidare se stesso/
);

console.log('TEST 7 SUPERATO - Validazione giocatori');


// TEST 8 - Indipendenza delle partite

const anotherBattle = new Battle(player1, player2);

battle.getPlayer('1').card.takeDamage(30);

assert.equal(battle.getPlayer('1').card.hp, 70);
assert.equal(anotherBattle.getPlayer('1').card.hp, 100);
assert.equal(player1.card.hp, 100);

assert.notEqual(battle.id, anotherBattle.id);

console.log('TEST 8 SUPERATO - Indipendenza partite');


console.log('\nTUTTI I TEST SUPERATI');