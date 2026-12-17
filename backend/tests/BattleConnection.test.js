import assert from 'node:assert/strict';

import Battle from '../battle/Battle.js';

import BattleEngine from '../battle/BattleEngine.js';

import { BattleState } from '../battle/BattleState.js';

import { CardTypes } from '../constants/CardTypes.js';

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


function createStartedBattle() {

    const battle = new Battle(
        createPlayer('1'),
        createPlayer('2')
    );

    battle.confirmDeposit('1');

    battle.confirmDeposit('2');

    battle.tossCoin();

    return battle;
}


const battle = createStartedBattle();

const engine = new BattleEngine();

const player = battle.getCurrentPlayer();

const opponent = battle.getOpponent(player.userId);

assert.equal(player.connected, true);

assert.equal(opponent.connected, true);

assert.equal(player.disconnectedAt, null);

assert.equal(opponent.disconnectedAt, null);

assert.equal(battle.areBothConnected(), true);

console.log('TEST 1 SUPERATO - Stato iniziale');

const originalTurnNumber = battle.turnNumber;

const originalCurrentPlayer = battle.currentPlayerId;

const disconnectResult = battle.disconnectPlayer(
    player.userId
);

assert.equal(player.connected, false);

assert.ok(player.disconnectedAt instanceof Date);

assert.equal(opponent.connected, true);

assert.equal(battle.areBothConnected(), false);

assert.equal(battle.state, BattleState.PAUSED);

assert.equal(
    disconnectResult.state,
    BattleState.PAUSED
);

console.log('TEST 2 SUPERATO - Disconnessione');

const originalDisconnection = player.disconnectedAt;

assert.equal(
    battle.disconnectPlayer(player.userId),
    null
);

assert.equal(
    player.disconnectedAt,
    originalDisconnection
);

console.log('TEST 3 SUPERATO - Disconnessione duplicata');

assert.throws(
    () => engine.executeMove(
        battle,
        player.userId,
        player.card.moves[0]._id
    ),
    /La battaglia non è in corso/
);

assert.equal(player.card.hp, 100);

assert.equal(opponent.card.hp, 100);

assert.equal(
    battle.turnNumber,
    originalTurnNumber
);

console.log('TEST 4 SUPERATO - Combattimento sospeso');

const reconnectResult = battle.reconnectPlayer(
    player.userId
);

assert.equal(player.connected, true);

assert.equal(player.disconnectedAt, null);

assert.equal(battle.areBothConnected(), true);

assert.equal(
    battle.state,
    BattleState.IN_PROGRESS
);

assert.equal(reconnectResult.resumed, true);

assert.equal(
    battle.turnNumber,
    originalTurnNumber
);

assert.equal(
    battle.currentPlayerId,
    originalCurrentPlayer
);

console.log('TEST 5 SUPERATO - Riconnessione');

battle.disconnectPlayer(player.userId);

battle.disconnectPlayer(opponent.userId);

assert.equal(player.connected, false);

assert.equal(opponent.connected, false);

assert.equal(battle.areBothConnected(), false);

assert.equal(battle.state, BattleState.PAUSED);

console.log('TEST 6 SUPERATO - Doppia disconnessione');

const partialReconnect = battle.reconnectPlayer(
    player.userId
);

assert.equal(player.connected, true);

assert.equal(opponent.connected, false);

assert.equal(battle.state, BattleState.PAUSED);

assert.equal(partialReconnect.resumed, false);

console.log('TEST 7 SUPERATO - Riconnessione parziale');

const completeReconnect = battle.reconnectPlayer(
    opponent.userId
);

assert.equal(battle.areBothConnected(), true);

assert.equal(
    battle.state,
    BattleState.IN_PROGRESS
);

assert.equal(completeReconnect.resumed, true);

assert.equal(
    battle.turnNumber,
    originalTurnNumber
);

assert.equal(
    battle.currentPlayerId,
    originalCurrentPlayer
);

console.log('TEST 8 SUPERATO - Riconnessione completa');

engine.executeMove(
    battle,
    player.userId,
    player.card.moves[0]._id
);

assert.equal(opponent.card.hp, 80);

assert.equal(
    battle.turnNumber,
    originalTurnNumber + 1
);

assert.equal(
    battle.currentPlayerId,
    opponent.userId
);

console.log('TEST 9 SUPERATO - Ripresa combattimento');

battle.surrender(player.userId);

assert.throws(
    () => battle.disconnectPlayer(player.userId),
    /La battaglia non può essere sospesa/
);

assert.throws(
    () => battle.reconnectPlayer(player.userId),
    /La battaglia non è sospesa/
);

assert.equal(battle.state, BattleState.FINISHED);

console.log('TEST 10 SUPERATO - Battaglia terminata');

console.log('\nTUTTI I TEST SUPERATI');