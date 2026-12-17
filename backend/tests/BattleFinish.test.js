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


// TEST 1 - Conclusione prima dell'inizio

const waitingBattle = new Battle(player1, player2);

assert.throws(
    () => waitingBattle.finish(
        '1',
        BattleFinishReasons.KNOCKOUT
    ),
    /La battaglia non può essere conclusa/
);

console.log('TEST 1 SUPERATO - Battaglia non iniziata');


// TEST 2 - Nessun vincitore

const battle = createStartedBattle();

assert.equal(battle.checkWinner(), null);

assert.equal(
    battle.state,
    BattleState.IN_PROGRESS
);

console.log('TEST 2 SUPERATO - Nessun vincitore');


// TEST 3 - Motivo non valido

assert.throws(
    () => battle.finish('1', 'INVALID_REASON'),
    /Motivo di conclusione non valido/
);

console.log('TEST 3 SUPERATO - Motivo non valido');


// TEST 4 - Knockout non valido

assert.throws(
    () => battle.finish(
        '1',
        BattleFinishReasons.KNOCKOUT
    ),
    /Risultato del knockout non valido/
);

console.log('TEST 4 SUPERATO - Knockout non valido');


// TEST 5 - Sconfitta della carta

const loser = battle.getPlayer('2');

loser.card.takeDamage(999);

const result = battle.checkWinner();

assert.equal(battle.winnerId, '1');
assert.equal(battle.loserId, '2');

assert.equal(
    battle.finishReason,
    BattleFinishReasons.KNOCKOUT
);

assert.equal(
    battle.state,
    BattleState.FINISHED
);

assert.equal(battle.currentPlayerId, null);

assert.ok(battle.finishedAt instanceof Date);

console.log('TEST 5 SUPERATO - Knockout');


// TEST 6 - Risultato della battaglia

assert.equal(result.winner.username, 'Claudio');
assert.equal(result.loser.username, 'Mario');

assert.equal(result.winner.tokenId, '15');
assert.equal(result.loser.tokenId, '28');

assert.equal(result.winner.card.nome, 'Angelo');
assert.equal(result.loser.card.nome, 'Toty');

assert.equal(result.loser.card.hp, 0);

console.log('TEST 6 SUPERATO - Risultato battaglia');


// TEST 7 - Doppia conclusione

assert.throws(
    () => battle.finish(
        '2',
        BattleFinishReasons.KNOCKOUT
    ),
    /La battaglia non può essere conclusa/
);

assert.equal(battle.winnerId, '1');

console.log('TEST 7 SUPERATO - Doppia conclusione');


// TEST 8 - Cambio turno dopo la conclusione

assert.throws(
    () => battle.nextTurn(),
    /La battaglia non è in corso/
);

console.log('TEST 8 SUPERATO - Cambio turno vietato');


// TEST 9 - Risultato prima della conclusione

const unfinishedBattle = createStartedBattle();

assert.throws(
    () => unfinishedBattle.getResult(),
    /La battaglia non è terminata/
);

console.log('TEST 9 SUPERATO - Risultato non disponibile');


console.log('\nTUTTI I TEST SUPERATI');