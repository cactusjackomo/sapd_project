import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';

import { BattleState } from '../battle/BattleState.js';
import { CardTypes } from '../constants/CardTypes.js';

import {
    BattleFinishReasons
} from '../constants/BattleConstants.js';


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


function createStartedBattle() {

    const battle = new Battle(player1, player2);

    battle.confirmDeposit('1');
    battle.confirmDeposit('2');

    battle.tossCoin();

    return battle;
}


// TEST 1 - Resa prima dell'inizio

const waitingBattle = new Battle(player1, player2);

assert.throws(
    () => waitingBattle.surrender('1'),
    /Non è possibile arrendersi in questo momento/
);

console.log('TEST 1 SUPERATO - Battaglia non iniziata');


// TEST 2 - Resa del giocatore

const battle = createStartedBattle();

battle.getPlayer('1').card.takeDamage(30);

const result = battle.surrender('1');

assert.equal(battle.winnerId, '2');
assert.equal(battle.loserId, '1');

assert.equal(
    battle.finishReason,
    BattleFinishReasons.SURRENDER
);

assert.equal(
    battle.state,
    BattleState.FINISHED
);

assert.equal(battle.currentPlayerId, null);

console.log('TEST 2 SUPERATO - Resa');


// TEST 3 - Conservazione degli HP

assert.equal(result.loser.card.hp, 70);
assert.equal(result.winner.card.hp, 120);

console.log('TEST 3 SUPERATO - Conservazione HP');


// TEST 4 - Doppia resa

assert.throws(
    () => battle.surrender('2'),
    /Non è possibile arrendersi in questo momento/
);

assert.equal(battle.winnerId, '2');

console.log('TEST 4 SUPERATO - Doppia resa');


// TEST 5 - Giocatore inesistente

const anotherBattle = createStartedBattle();

assert.throws(
    () => anotherBattle.surrender('999'),
    /Giocatore non presente nella battaglia/
);

assert.equal(
    anotherBattle.state,
    BattleState.IN_PROGRESS
);

console.log('TEST 5 SUPERATO - Giocatore inesistente');


// TEST 6 - Resa fuori dal proprio turno

const currentPlayer = anotherBattle.getCurrentPlayer();

const opponent = anotherBattle.getOpponent(
    currentPlayer.userId
);

const anotherResult = anotherBattle.surrender(
    opponent.userId
);

assert.equal(
    anotherResult.winner.userId,
    currentPlayer.userId
);

console.log('TEST 6 SUPERATO - Resa fuori turno');


// TEST 7 - Resa durante la sospensione

const pausedBattle = createStartedBattle();

pausedBattle.state = BattleState.PAUSED;

pausedBattle.surrender('1');

assert.equal(
    pausedBattle.state,
    BattleState.FINISHED
);

assert.equal(pausedBattle.winnerId, '2');

console.log('TEST 7 SUPERATO - Resa durante sospensione');


console.log('\nTUTTI I TEST SUPERATI');