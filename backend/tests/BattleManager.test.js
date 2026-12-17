import assert from 'node:assert/strict';
import { test } from 'node:test';

import BattleManager from '../battle/BattleManager.js';
import Battle from '../battle/Battle.js';
import BattleSession from '../battle/BattleSession.js';

import { BattleState } from '../battle/BattleState.js';
import { CardTypes } from '../constants/CardTypes.js';

import {
    MoveCategories,
    MoveTypes
} from '../constants/MoveConstants.js';

import {
    BattleConfig,
    BattleFinishReasons,
    BattleCancelReasons
} from '../constants/BattleConstants.js';





test('Inizializzazione del BattleManager', () => {

    const manager = new BattleManager();

    assert.ok(
        manager.battles instanceof Map
    );

    assert.ok(
        manager.playerBattles instanceof Map
    );

    console.log(
        'TEST 1 SUPERATO - Inizializzazione BattleManager'
    );

});


test('Registro delle battaglie inizialmente vuoto', () => {

    const manager = new BattleManager();

    assert.equal(
        manager.battles.size,
        0
    );

    assert.equal(
        manager.getBattleCount(),
        0
    );

    console.log(
        'TEST 2 SUPERATO - Registro battaglie vuoto'
    );

});


test('Registro dei giocatori inizialmente vuoto', () => {

    const manager = new BattleManager();

    assert.equal(
        manager.playerBattles.size,
        0
    );

    assert.equal(
        manager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 3 SUPERATO - Registro giocatori vuoto'
    );

});


test('Indipendenza delle istanze del BattleManager', () => {

    const manager1 = new BattleManager();

    const manager2 = new BattleManager();

    assert.notEqual(
        manager1.battles,
        manager2.battles
    );

    assert.notEqual(
        manager1.playerBattles,
        manager2.playerBattles
    );

    assert.notEqual(
        manager1.battles,
        manager1.playerBattles
    );

    console.log(
        'TEST 4 SUPERATO - Indipendenza delle istanze'
    );

});

function createStartedBattle(manager, userId1, userId2) {

    const session = manager.createBattle(
        createPlayer(userId1),
        createPlayer(userId2)
    );

    const battleId = session.battle.id;

    manager.confirmDeposit(battleId, userId1);

    manager.confirmDeposit(battleId, userId2);

    manager.startBattle(battleId);

    return session;

}



function executeCurrentPlayerAttack(manager, session) {

    const battle = session.battle;

    const currentPlayer = battle.getCurrentPlayer();

    return manager.executeMove(

        battle.id,

        currentPlayer.userId,

        `attack${currentPlayer.userId}`,

        battle.turnNumber

    );

}




function createPlayer(userId) {

    return {

        userId: userId,

        username: `Player${userId}`,

        walletAddress: `wallet${userId}`,

        tokenId: String(userId),

        card: {

            _id: `card${userId}`,

            nome: `Carta${userId}`,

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

test('Creazione della battaglia', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.ok(
        session instanceof BattleSession
    );

    assert.ok(
        session.battle instanceof Battle
    );

    assert.ok(
        session.battle.id
    );

    assert.equal(
        session.battle.players.length,
        2
    );

    assert.equal(
        session.battle.getPlayer('1').userId,
        '1'
    );

    assert.equal(
        session.battle.getPlayer('2').userId,
        '2'
    );

    console.log(
        'TEST 5 SUPERATO - Creazione della battaglia'
    );

});

test('Registrazione della battaglia', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battleId = session.battle.id;

    assert.equal(
        manager.getBattleCount(),
        1
    );

    assert.equal(
        manager.battles.has(battleId),
        true
    );

    assert.equal(
        manager.battles.get(battleId),
        session
    );

    console.log(
        'TEST 6 SUPERATO - Registrazione della battaglia'
    );

});

test('Registrazione dei giocatori', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battleId = session.battle.id;

    assert.equal(
        manager.getPlayerCount(),
        2
    );

    assert.equal(
        manager.playerBattles.has('1'),
        true
    );

    assert.equal(
        manager.playerBattles.has('2'),
        true
    );

    assert.equal(
        manager.playerBattles.get('1'),
        battleId
    );

    assert.equal(
        manager.playerBattles.get('2'),
        battleId
    );

    console.log(
        'TEST 7 SUPERATO - Registrazione dei giocatori'
    );

});

test('Creazione senza avvio del combattimento', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        battle.areBothDeposited(),
        false
    );

    assert.equal(
        battle.getPlayer('1').deposited,
        false
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(
        battle.currentPlayerId,
        null
    );

    assert.equal(
        battle.turnNumber,
        0
    );

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    assert.equal(
        session.reconnectionManager.timers.size,
        0
    );

    console.log(
        'TEST 8 SUPERATO - Combattimento non ancora avviato'
    );

});

test('Creazione di più battaglie', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    assert.equal(
        manager.getBattleCount(),
        2
    );

    assert.equal(
        manager.getPlayerCount(),
        4
    );

    assert.notEqual(
        sessionA.battle.id,
        sessionB.battle.id
    );

    assert.equal(
        manager.battles.get(sessionA.battle.id),
        sessionA
    );

    assert.equal(
        manager.battles.get(sessionB.battle.id),
        sessionB
    );

    assert.equal(
        manager.playerBattles.get('1'),
        sessionA.battle.id
    );

    assert.equal(
        manager.playerBattles.get('2'),
        sessionA.battle.id
    );

    assert.equal(
        manager.playerBattles.get('3'),
        sessionB.battle.id
    );

    assert.equal(
        manager.playerBattles.get('4'),
        sessionB.battle.id
    );

    console.log(
        'TEST 9 SUPERATO - Creazione di più battaglie'
    );

});

test('Protezione delle registrazioni esistenti', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('3'),
            createPlayer('1')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(
        manager.getBattleCount(),
        1
    );

    assert.equal(
        manager.getPlayerCount(),
        2
    );

    assert.equal(
        manager.playerBattles.get('1'),
        session.battle.id
    );

    assert.equal(
        manager.playerBattles.get('2'),
        session.battle.id
    );

    assert.equal(
        manager.playerBattles.has('3'),
        false
    );

    console.log(
        'TEST 10 SUPERATO - Registrazioni esistenti protette'
    );

});

test('Verifica esistenza della battaglia', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.equal(
        manager.hasBattle(session.battle.id),
        true
    );

    assert.equal(
        manager.hasBattle('battle-inesistente'),
        false
    );

    console.log(
        'TEST 11 SUPERATO - Verifica esistenza battaglia'
    );

});

test('Recupero della battaglia tramite identificativo', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const retrievedSession = manager.getBattle(
        session.battle.id
    );

    assert.equal(
        retrievedSession,
        session
    );

    assert.equal(
        retrievedSession.battle.id,
        session.battle.id
    );

    assert.ok(
        retrievedSession instanceof BattleSession
    );

    console.log(
        'TEST 12 SUPERATO - Recupero tramite identificativo'
    );

});

test('Ricerca di una battaglia inesistente', () => {

    const manager = new BattleManager();

    assert.equal(
        manager.getBattle('battle-inesistente'),
        null
    );

    assert.equal(
        manager.getBattle(null),
        null
    );

    assert.equal(
        manager.getBattle(undefined),
        null
    );

    assert.equal(
        manager.getBattleCount(),
        0
    );

    console.log(
        'TEST 13 SUPERATO - Battaglia inesistente'
    );

});

test('Verifica partecipazione del giocatore', () => {

    const manager = new BattleManager();

    manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.equal(
        manager.isPlayerInBattle('1'),
        true
    );

    assert.equal(
        manager.isPlayerInBattle('2'),
        true
    );

    assert.equal(
        manager.isPlayerInBattle('3'),
        false
    );

    assert.equal(
        manager.isPlayerInBattle(null),
        false
    );

    assert.equal(
        manager.isPlayerInBattle(undefined),
        false
    );

    console.log(
        'TEST 14 SUPERATO - Verifica partecipazione giocatore'
    );

});

test('Recupero della battaglia tramite giocatore', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionPlayer1 = manager.getBattleByPlayer('1');

    const sessionPlayer2 = manager.getBattleByPlayer('2');

    assert.equal(
        sessionPlayer1,
        session
    );

    assert.equal(
        sessionPlayer2,
        session
    );

    assert.equal(
        sessionPlayer1,
        sessionPlayer2
    );

    assert.equal(
        manager.getBattleByPlayer('3'),
        null
    );

    assert.equal(
        manager.getBattleByPlayer(null),
        null
    );

    assert.equal(
        manager.getBattleByPlayer(undefined),
        null
    );

    console.log(
        'TEST 15 SUPERATO - Recupero tramite giocatore'
    );

});

test('Normalizzazione degli identificativi dei giocatori', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer(1),
        createPlayer(2)
    );

    assert.equal(
        manager.isPlayerInBattle(1),
        true
    );

    assert.equal(
        manager.isPlayerInBattle('1'),
        true
    );

    assert.equal(
        manager.getBattleByPlayer(1),
        session
    );

    assert.equal(
        manager.getBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.getBattleByPlayer(2),
        session
    );

    assert.equal(
        manager.getBattleByPlayer('2'),
        session
    );

    assert.equal(
        manager.getPlayerCount(),
        2
    );

    console.log(
        'TEST 16 SUPERATO - Normalizzazione identificativi'
    );

});

test('Ricerca tra più battaglie contemporanee', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    const sessionC = manager.createBattle(
        createPlayer('5'),
        createPlayer('6')
    );

    assert.equal(
        manager.getBattle(sessionA.battle.id),
        sessionA
    );

    assert.equal(
        manager.getBattle(sessionB.battle.id),
        sessionB
    );

    assert.equal(
        manager.getBattle(sessionC.battle.id),
        sessionC
    );

    assert.equal(
        manager.getBattleByPlayer('1'),
        sessionA
    );

    assert.equal(
        manager.getBattleByPlayer('2'),
        sessionA
    );

    assert.equal(
        manager.getBattleByPlayer('3'),
        sessionB
    );

    assert.equal(
        manager.getBattleByPlayer('4'),
        sessionB
    );

    assert.equal(
        manager.getBattleByPlayer('5'),
        sessionC
    );

    assert.equal(
        manager.getBattleByPlayer('6'),
        sessionC
    );

    assert.equal(
        manager.getBattleByPlayer('7'),
        null
    );

    assert.equal(
        manager.getBattleCount(),
        3
    );

    assert.equal(
        manager.getPlayerCount(),
        6
    );

    console.log(
        'TEST 17 SUPERATO - Ricerca tra più battaglie'
    );

});

test('Primo giocatore già impegnato', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('3')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(
        manager.getBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 18 SUPERATO - Primo giocatore già impegnato'
    );

});

test('Secondo giocatore già impegnato', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('3'),
            createPlayer('2')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(
        manager.getBattleByPlayer('2'),
        session
    );

    assert.equal(
        manager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 19 SUPERATO - Secondo giocatore già impegnato'
    );

});

test('Creazione duplicata della stessa battaglia', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('2')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(
        manager.getBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.getBattleByPlayer('2'),
        session
    );

    console.log(
        'TEST 20 SUPERATO - Creazione duplicata impedita'
    );

});

test('Giocatori impegnati in battaglie differenti', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('3')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(manager.getBattleCount(), 2);

    assert.equal(manager.getPlayerCount(), 4);

    assert.equal(
        manager.getBattleByPlayer('1'),
        sessionA
    );

    assert.equal(
        manager.getBattleByPlayer('2'),
        sessionA
    );

    assert.equal(
        manager.getBattleByPlayer('3'),
        sessionB
    );

    assert.equal(
        manager.getBattleByPlayer('4'),
        sessionB
    );

    console.log(
        'TEST 21 SUPERATO - Battaglie differenti protette'
    );

});

test('Tentativo di sfidare se stessi', () => {

    const manager = new BattleManager();

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('1')
        ),

        /Un giocatore non può sfidare se stesso/

    );

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    assert.equal(
        manager.isPlayerInBattle('1'),
        false
    );

    console.log(
        'TEST 22 SUPERATO - Sfida contro se stessi impedita'
    );

});

test('Partecipazione multipla con identificativi differenti', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer(1),
        createPlayer(2)
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('3')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(
        manager.getBattleByPlayer(1),
        session
    );

    assert.equal(
        manager.getBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 23 SUPERATO - Partecipazione multipla con ID differenti impedita'
    );

});

test('Partecipazione multipla con identificativi differenti', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer(1),
        createPlayer(2)
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('3')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(
        manager.getBattleByPlayer(1),
        session
    );

    assert.equal(
        manager.getBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 23 SUPERATO - Partecipazione multipla con ID differenti impedita'
    );

});

test('Creazione con identificativo mancante', () => {

    const manager = new BattleManager();

    const invalidPlayer = createPlayer('3');

    delete invalidPlayer.userId;

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            invalidPlayer
        ),

        /Identificativo del giocatore mancante/

    );

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    assert.equal(
        manager.isPlayerInBattle('1'),
        false
    );

    console.log(
        'TEST 25 SUPERATO - Identificativo mancante gestito'
    );

});

test('Funzionamento dopo richieste non valide', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('1'),
            createPlayer('3')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('3'),
            createPlayer('2')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.throws(

        () => manager.createBattle(
            createPlayer('3'),
            createPlayer('3')
        ),

        /Un giocatore non può sfidare se stesso/

    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    assert.equal(manager.getBattleCount(), 2);

    assert.equal(manager.getPlayerCount(), 4);

    assert.equal(
        manager.getBattleByPlayer('1'),
        sessionA
    );

    assert.equal(
        manager.getBattleByPlayer('2'),
        sessionA
    );

    assert.equal(
        manager.getBattleByPlayer('3'),
        sessionB
    );

    assert.equal(
        manager.getBattleByPlayer('4'),
        sessionB
    );

    assert.equal(
        sessionA.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        sessionB.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    console.log(
        'TEST 26 SUPERATO - Funzionamento dopo richieste non valide'
    );

});

test('Recupero obbligatorio della battaglia', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const retrievedSession = manager.requireBattle(
        session.battle.id
    );

    assert.equal(
        retrievedSession,
        session
    );

    assert.ok(
        retrievedSession instanceof BattleSession
    );

    console.log(
        'TEST 27 SUPERATO - Recupero obbligatorio battaglia'
    );

});

test('Recupero obbligatorio di una battaglia inesistente', () => {

    const manager = new BattleManager();

    assert.throws(

        () => manager.requireBattle(
            'battle-inesistente'
        ),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.requireBattle(null),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.requireBattle(undefined),

        /Battaglia non trovata/

    );

    assert.equal(
        manager.getBattleCount(),
        0
    );

    assert.equal(
        manager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 28 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Recupero obbligatorio tramite giocatore', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.equal(
        manager.requireBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.requireBattleByPlayer('2'),
        session
    );

    console.log(
        'TEST 29 SUPERATO - Recupero obbligatorio tramite giocatore'
    );

});

test('Recupero obbligatorio tramite giocatore non registrato', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.requireBattleByPlayer('3'),

        /Il giocatore non è associato a nessuna battaglia/

    );

    assert.throws(

        () => manager.requireBattleByPlayer(null),

        /Il giocatore non è associato a nessuna battaglia/

    );

    assert.throws(

        () => manager.requireBattleByPlayer(undefined),

        /Il giocatore non è associato a nessuna battaglia/

    );

    assert.equal(
        manager.getBattleCount(),
        1
    );

    assert.equal(
        manager.getPlayerCount(),
        2
    );

    assert.equal(
        manager.getBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.getBattleByPlayer('2'),
        session
    );

    console.log(
        'TEST 30 SUPERATO - Giocatore non registrato gestito'
    );

});

test('Normalizzazione nel recupero obbligatorio', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer(1),
        createPlayer(2)
    );

    assert.equal(
        manager.requireBattleByPlayer(1),
        session
    );

    assert.equal(
        manager.requireBattleByPlayer('1'),
        session
    );

    assert.equal(
        manager.requireBattleByPlayer(2),
        session
    );

    assert.equal(
        manager.requireBattleByPlayer('2'),
        session
    );

    console.log(
        'TEST 31 SUPERATO - Normalizzazione recupero obbligatorio'
    );

});

test('Recupero obbligatorio tra battaglie indipendenti', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    assert.equal(
        manager.requireBattle(sessionA.battle.id),
        sessionA
    );

    assert.equal(
        manager.requireBattle(sessionB.battle.id),
        sessionB
    );

    assert.equal(
        manager.requireBattleByPlayer('1'),
        sessionA
    );

    assert.equal(
        manager.requireBattleByPlayer('2'),
        sessionA
    );

    assert.equal(
        manager.requireBattleByPlayer('3'),
        sessionB
    );

    assert.equal(
        manager.requireBattleByPlayer('4'),
        sessionB
    );

    assert.notEqual(
        manager.requireBattleByPlayer('1'),
        manager.requireBattleByPlayer('3')
    );

    assert.equal(
        sessionA.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        sessionB.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        sessionA.turnManager.isRunning(),
        false
    );

    assert.equal(
        sessionB.turnManager.isRunning(),
        false
    );

    assert.equal(
        manager.getBattleCount(),
        2
    );

    assert.equal(
        manager.getPlayerCount(),
        4
    );

    console.log(
        'TEST 32 SUPERATO - Recupero tra battaglie indipendenti'
    );

});

test('Conferma centralizzata del primo deposito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const result = manager.confirmDeposit(
        battle.id,
        '1'
    );

    assert.equal(result.battleId, battle.id);

    assert.equal(result.userId, '1');

    assert.equal(result.username, 'Player1');

    assert.equal(result.deposited, true);

    assert.equal(result.bothDeposited, false);

    assert.equal(
        result.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        battle.getPlayer('1').deposited,
        true
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    console.log(
        'TEST 33 SUPERATO - Primo deposito confermato'
    );

});

test('Conferma centralizzata del secondo deposito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    const result = manager.confirmDeposit(
        battle.id,
        '2'
    );

    assert.equal(result.userId, '2');

    assert.equal(result.deposited, true);

    assert.equal(result.bothDeposited, true);

    assert.equal(
        result.state,
        BattleState.COIN_TOSS
    );

    assert.equal(
        battle.state,
        BattleState.COIN_TOSS
    );

    assert.equal(
        battle.areBothDeposited(),
        true
    );

    assert.equal(battle.currentPlayerId, null);

    assert.equal(battle.turnNumber, 0);

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    console.log(
        'TEST 34 SUPERATO - Entrambi i depositi confermati'
    );

});

test('Conferma dei depositi in ordine inverso', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const firstResult = manager.confirmDeposit(
        battle.id,
        '2'
    );

    assert.equal(firstResult.bothDeposited, false);

    assert.equal(
        firstResult.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    const secondResult = manager.confirmDeposit(
        battle.id,
        '1'
    );

    assert.equal(secondResult.bothDeposited, true);

    assert.equal(
        secondResult.state,
        BattleState.COIN_TOSS
    );

    assert.equal(battle.currentPlayerId, null);

    assert.equal(battle.firstPlayerId, null);

    console.log(
        'TEST 35 SUPERATO - Ordine inverso dei depositi'
    );

});

test('Conferma duplicata del deposito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const firstResult = manager.confirmDeposit(
        battle.id,
        '1'
    );

    const duplicateResult = manager.confirmDeposit(
        battle.id,
        '1'
    );

    assert.deepEqual(
        firstResult,
        duplicateResult
    );

    assert.equal(
        battle.getPlayer('1').deposited,
        true
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    manager.confirmDeposit(battle.id, '2');

    const finalResult = manager.confirmDeposit(
        battle.id,
        '1'
    );

    assert.equal(finalResult.bothDeposited, true);

    assert.equal(
        finalResult.state,
        BattleState.COIN_TOSS
    );

    assert.equal(battle.turnNumber, 0);

    console.log(
        'TEST 36 SUPERATO - Deposito duplicato gestito'
    );

});

test('Deposito per una battaglia inesistente', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.confirmDeposit(
            'battle-inesistente',
            '1'
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        session.battle.getPlayer('1').deposited,
        false
    );

    assert.equal(
        session.battle.getPlayer('2').deposited,
        false
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 37 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Deposito di un giocatore estraneo alla battaglia', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.throws(

        () => manager.confirmDeposit(
            battle.id,
            '3'
        ),

        /Giocatore non presente nella battaglia/

    );

    assert.equal(
        battle.getPlayer('1').deposited,
        false
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        manager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 38 SUPERATO - Giocatore estraneo rifiutato'
    );

});

test('Isolamento dei depositi tra battaglie differenti', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    manager.confirmDeposit(battleA.id, '1');

    assert.throws(

        () => manager.confirmDeposit(
            battleA.id,
            '3'
        ),

        /Giocatore non presente nella battaglia/

    );

    manager.confirmDeposit(battleA.id, '2');

    assert.equal(
        battleA.state,
        BattleState.COIN_TOSS
    );

    assert.equal(
        battleA.areBothDeposited(),
        true
    );

    assert.equal(
        battleB.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        battleB.getPlayer('3').deposited,
        false
    );

    assert.equal(
        battleB.getPlayer('4').deposited,
        false
    );

    assert.equal(
        sessionA.turnManager.isRunning(),
        false
    );

    assert.equal(
        sessionB.turnManager.isRunning(),
        false
    );

    assert.equal(manager.getBattleCount(), 2);

    assert.equal(manager.getPlayerCount(), 4);

    console.log(
        'TEST 39 SUPERATO - Depositi tra battaglie isolati'
    );

});

test('Tentativo di deposito dopo annullamento', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    battle.cancel();

    assert.throws(

        () => manager.confirmDeposit(
            battle.id,
            '2'
        ),

        /La battaglia non è in attesa dei depositi/

    );

    assert.equal(
        battle.state,
        BattleState.CANCELLED
    );

    assert.equal(
        battle.getPlayer('1').deposited,
        true
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    console.log(
        'TEST 40 SUPERATO - Deposito dopo annullamento impedito'
    );

});

test('Avvio centralizzato della battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        manager.confirmDeposit(battle.id, '1');

        manager.confirmDeposit(battle.id, '2');

        const result = manager.startBattle(battle.id);

        assert.equal(
            result.battleId,
            battle.id
        );

        assert.equal(
            result.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            result.turnNumber,
            1
        );

        assert.equal(
            battle.turnNumber,
            1
        );

        assert.ok(
            ['1', '2'].includes(result.firstPlayerId)
        );

        assert.equal(
            battle.firstPlayerId,
            result.firstPlayerId
        );

        assert.equal(
            battle.currentPlayerId,
            result.firstPlayerId
        );

        assert.equal(
            result.username,
            battle.getCurrentPlayer().username
        );

        console.log(
            'TEST 41 SUPERATO - Avvio centralizzato'
        );

    } finally {

        session.stop();

    }

});

test('Attivazione del timer del primo turno', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        manager.confirmDeposit(battle.id, '1');

        manager.confirmDeposit(battle.id, '2');

        const result = manager.startBattle(battle.id);

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            result.deadline,
            BattleConfig.TURN_DURATION_MS
        );

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS
        );

        t.mock.timers.tick(5000);

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        console.log(
            'TEST 42 SUPERATO - Timer del primo turno attivo'
        );

    } finally {

        session.stop();

    }

});

test('Tentativo di avvio senza depositi', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        assert.throws(

            () => manager.startBattle(battle.id),

            /Il lancio della moneta non è consentito/

        );

        assert.equal(
            battle.state,
            BattleState.WAITING_FOR_DEPOSITS
        );

        assert.equal(
            battle.firstPlayerId,
            null
        );

        assert.equal(
            battle.currentPlayerId,
            null
        );

        assert.equal(
            battle.turnNumber,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        console.log(
            'TEST 43 SUPERATO - Avvio senza depositi impedito'
        );

    } finally {

        session.stop();

    }

});

test('Tentativo di avvio con un solo deposito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        manager.confirmDeposit(battle.id, '1');

        assert.throws(

            () => manager.startBattle(battle.id),

            /Il lancio della moneta non è consentito/

        );

        assert.equal(
            battle.state,
            BattleState.WAITING_FOR_DEPOSITS
        );

        assert.equal(
            battle.getPlayer('1').deposited,
            true
        );

        assert.equal(
            battle.getPlayer('2').deposited,
            false
        );

        assert.equal(
            battle.currentPlayerId,
            null
        );

        assert.equal(
            battle.turnNumber,
            0
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        console.log(
            'TEST 44 SUPERATO - Avvio con un solo deposito impedito'
        );

    } finally {

        session.stop();

    }

});

test('Tentativo di doppio avvio della battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        manager.confirmDeposit(battle.id, '1');

        manager.confirmDeposit(battle.id, '2');

        const result = manager.startBattle(battle.id);

        const originalFirstPlayerId = battle.firstPlayerId;

        const originalDeadline = result.deadline;

        t.mock.timers.tick(5000);

        const remainingTime = session.getRemainingTime();

        assert.throws(

            () => manager.startBattle(battle.id),

            /Il lancio della moneta non è consentito/

        );

        assert.equal(
            battle.firstPlayerId,
            originalFirstPlayerId
        );

        assert.equal(
            battle.currentPlayerId,
            originalFirstPlayerId
        );

        assert.equal(
            battle.turnNumber,
            1
        );

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(
            session.getRemainingTime(),
            remainingTime
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        console.log(
            'TEST 45 SUPERATO - Doppio avvio impedito'
        );

    } finally {

        session.stop();

    }

});

test('Avvio di una battaglia inesistente', () => {

    const manager = new BattleManager();

    assert.throws(

        () => manager.startBattle(
            'battle-inesistente'
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        manager.getBattleCount(),
        0
    );

    assert.equal(
        manager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 46 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Tentativo di avvio di una battaglia annullata', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        manager.confirmDeposit(battle.id, '1');

        battle.cancel();

        assert.throws(

            () => manager.startBattle(battle.id),

            /Il lancio della moneta non è consentito/

        );

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        assert.equal(
            battle.currentPlayerId,
            null
        );

        assert.equal(
            battle.firstPlayerId,
            null
        );

        assert.equal(
            battle.winnerId,
            null
        );

        assert.equal(
            battle.loserId,
            null
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        console.log(
            'TEST 47 SUPERATO - Avvio dopo annullamento impedito'
        );

    } finally {

        session.stop();

    }

});

test('Avvio indipendente di più battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    const duration = BattleConfig.TURN_DURATION_MS;

    try {

        manager.confirmDeposit(battleA.id, '1');

        manager.confirmDeposit(battleA.id, '2');

        manager.confirmDeposit(battleB.id, '3');

        manager.confirmDeposit(battleB.id, '4');

        const resultA = manager.startBattle(battleA.id);

        assert.equal(
            battleA.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            battleB.state,
            BattleState.COIN_TOSS
        );

        assert.equal(
            sessionB.turnManager.isRunning(),
            false
        );

        t.mock.timers.tick(5000);

        const resultB = manager.startBattle(battleB.id);

        assert.equal(
            battleB.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            resultA.deadline,
            duration
        );

        assert.equal(
            resultB.deadline,
            duration + 5000
        );

        assert.ok(
            ['1', '2'].includes(resultA.firstPlayerId)
        );

        assert.ok(
            ['3', '4'].includes(resultB.firstPlayerId)
        );

        t.mock.timers.tick(5000);

        assert.equal(
            sessionA.getRemainingTime(),
            duration - 10000
        );

        assert.equal(
            sessionB.getRemainingTime(),
            duration - 5000
        );

        assert.equal(
            manager.getBattleCount(),
            2
        );

        assert.equal(
            manager.getPlayerCount(),
            4
        );

        console.log(
            'TEST 48 SUPERATO - Avvio indipendente delle battaglie'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});
test('Esecuzione centralizzata di un attacco', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const attacker = battle.getCurrentPlayer();

        const defender = battle.getOpponent(
            attacker.userId
        );

        const result = manager.executeMove(
            battle.id,
            attacker.userId,
            `attack${attacker.userId}`,
            1
        );

        assert.equal(result.battleId, battle.id);

        assert.equal(result.attackerId, attacker.userId);

        assert.equal(result.defenderId, defender.userId);

        assert.equal(attacker.card.hp, 100);

        assert.equal(defender.card.hp, 80);

        assert.equal(battle.turnNumber, 2);

        assert.equal(
            battle.currentPlayerId,
            defender.userId
        );

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(result.battleResult, null);

        console.log(
            'TEST 49 SUPERATO - Attacco centralizzato'
        );

    } finally {

        session.stop();

    }

});

test('Attivazione del timer dopo una mossa centralizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        const attacker = battle.getCurrentPlayer();

        const result = manager.executeMove(
            battle.id,
            attacker.userId,
            `attack${attacker.userId}`,
            1
        );

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS
        );

        assert.equal(
            result.deadline,
            5000 + BattleConfig.TURN_DURATION_MS
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 50 SUPERATO - Timer successivo attivato'
        );

    } finally {

        session.stop();

    }

});

test('Esecuzione centralizzata fuori turno', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const currentPlayer = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            currentPlayer.userId
        );

        t.mock.timers.tick(5000);

        const originalDeadline = session.turnManager.deadline;

        assert.throws(

            () => manager.executeMove(
                battle.id,
                opponent.userId,
                `attack${opponent.userId}`,
                1
            ),

            /Non è il tuo turno/

        );

        assert.equal(currentPlayer.card.hp, 100);

        assert.equal(opponent.card.hp, 100);

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            battle.currentPlayerId,
            currentPlayer.userId
        );

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        console.log(
            'TEST 51 SUPERATO - Esecuzione fuori turno impedita'
        );

    } finally {

        session.stop();

    }

});

test('Esecuzione centralizzata di una mossa inesistente', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const attacker = battle.getCurrentPlayer();

        const defender = battle.getOpponent(
            attacker.userId
        );

        const originalDeadline = session.turnManager.deadline;

        assert.throws(

            () => manager.executeMove(
                battle.id,
                attacker.userId,
                'mossa-inesistente',
                1
            ),

            /Mossa non disponibile per questa carta/

        );

        assert.equal(attacker.card.hp, 100);

        assert.equal(defender.card.hp, 100);

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        console.log(
            'TEST 52 SUPERATO - Mossa inesistente rifiutata'
        );

    } finally {

        session.stop();

    }

});

test('Esecuzione di una richiesta relativa a un turno precedente', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const firstPlayer = battle.getCurrentPlayer();

        const secondPlayer = battle.getOpponent(
            firstPlayer.userId
        );

        manager.executeMove(
            battle.id,
            firstPlayer.userId,
            `attack${firstPlayer.userId}`,
            1
        );

        manager.executeMove(
            battle.id,
            secondPlayer.userId,
            `attack${secondPlayer.userId}`,
            2
        );

        assert.equal(battle.turnNumber, 3);

        assert.equal(
            battle.currentPlayerId,
            firstPlayer.userId
        );

        const originalDeadline = session.turnManager.deadline;

        assert.throws(

            () => manager.executeMove(
                battle.id,
                firstPlayer.userId,
                `attack${firstPlayer.userId}`,
                1
            ),

            /Il turno non è più valido/

        );

        assert.equal(firstPlayer.card.hp, 80);

        assert.equal(secondPlayer.card.hp, 80);

        assert.equal(battle.turnNumber, 3);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        console.log(
            'TEST 53 SUPERATO - Richiesta di un turno precedente rifiutata'
        );

    } finally {

        session.stop();

    }

});

test('Esecuzione di una mossa prima dell’avvio', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.throws(

        () => manager.executeMove(
            battle.id,
            '1',
            'attack1',
            0
        ),

        /La battaglia non è in corso/

    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.getPlayer('1').card.hp, 100);

    assert.equal(battle.getPlayer('2').card.hp, 100);

    assert.equal(battle.turnNumber, 0);

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    console.log(
        'TEST 54 SUPERATO - Attacco prima dell’avvio impedito'
    );

});

test('Esecuzione da parte di un giocatore di un’altra battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        const attackerB = battleB.getCurrentPlayer();

        assert.throws(

            () => manager.executeMove(
                battleA.id,
                attackerB.userId,
                `attack${attackerB.userId}`,
                1
            ),

            /Giocatore non presente nella battaglia/

        );

        for (const player of battleA.players) {

            assert.equal(player.card.hp, 100);

        }

        for (const player of battleB.players) {

            assert.equal(player.card.hp, 100);

        }

        assert.equal(battleA.turnNumber, 1);

        assert.equal(battleB.turnNumber, 1);

        console.log(
            'TEST 55 SUPERATO - Giocatore di un’altra battaglia rifiutato'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Esecuzione su una battaglia inesistente', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.executeMove(
            'battle-inesistente',
            '1',
            'attack1',
            1
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        session.battle.getPlayer('1').card.hp,
        100
    );

    assert.equal(
        session.battle.getPlayer('2').card.hp,
        100
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 56 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Isolamento delle mosse tra battaglie differenti', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        t.mock.timers.tick(5000);

        const attackerA = battleA.getCurrentPlayer();

        const defenderA = battleA.getOpponent(
            attackerA.userId
        );

        const currentPlayerB = battleB.currentPlayerId;

        const deadlineB = sessionB.turnManager.deadline;

        manager.executeMove(
            battleA.id,
            attackerA.userId,
            `attack${attackerA.userId}`,
            1
        );

        assert.equal(defenderA.card.hp, 80);

        assert.equal(battleA.turnNumber, 2);

        assert.equal(battleB.turnNumber, 1);

        assert.equal(
            battleB.currentPlayerId,
            currentPlayerB
        );

        for (const player of battleB.players) {

            assert.equal(player.card.hp, 100);

        }

        assert.equal(
            sessionB.turnManager.deadline,
            deadlineB
        );

        assert.equal(
            sessionA.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS
        );

        assert.equal(
            sessionB.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        console.log(
            'TEST 57 SUPERATO - Isolamento delle mosse'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Conclusione della battaglia attraverso un attacco centralizzato', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const attacker = battle.getCurrentPlayer();

        const defender = battle.getOpponent(
            attacker.userId
        );

        defender.card.hp = 20;

        const result = manager.executeMove(
            battle.id,
            attacker.userId,
            `attack${attacker.userId}`,
            1
        );

        assert.equal(defender.card.hp, 0);

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            battle.winnerId,
            attacker.userId
        );

        assert.equal(
            battle.loserId,
            defender.userId
        );

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(
            result.battleResult.winner.userId,
            attacker.userId
        );

        assert.equal(
            result.battleResult.loser.userId,
            defender.userId
        );

        assert.equal(result.nextTurn, null);

        assert.equal(result.deadline, null);

        assert.equal(battle.currentPlayerId, null);

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        assert.throws(

            () => manager.executeMove(
                battle.id,
                attacker.userId,
                `attack${attacker.userId}`,
                1
            ),

            /La battaglia non è in corso/

        );

        console.log(
            'TEST 58 SUPERATO - Conclusione centralizzata della battaglia'
        );

    } finally {

        session.stop();

    }

});

test('Resa centralizzata del giocatore di turno', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const player = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            player.userId
        );

        const result = manager.surrender(
            battle.id,
            player.userId
        );

        assert.equal(result.battleId, battle.id);

        assert.equal(
            result.state,
            BattleState.FINISHED
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(
            result.winner.userId,
            opponent.userId
        );

        assert.equal(
            result.loser.userId,
            player.userId
        );

        assert.equal(
            battle.winnerId,
            opponent.userId
        );

        assert.equal(
            battle.loserId,
            player.userId
        );

        assert.equal(battle.currentPlayerId, null);

        assert.equal(battle.turnNumber, 1);

        console.log(
            'TEST 59 SUPERATO - Resa centralizzata'
        );

    } finally {

        session.stop();

    }

});

test('Resa centralizzata fuori turno', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const currentPlayer = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            currentPlayer.userId
        );

        const result = manager.surrender(
            battle.id,
            opponent.userId
        );

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(
            result.winner.userId,
            currentPlayer.userId
        );

        assert.equal(
            result.loser.userId,
            opponent.userId
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        console.log(
            'TEST 60 SUPERATO - Resa fuori turno consentita'
        );

    } finally {

        session.stop();

    }

});

test('Conservazione degli HP dopo la resa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const player = battle.getPlayer('1');

        const opponent = battle.getPlayer('2');

        player.card.hp = 40;

        opponent.card.hp = 70;

        const result = manager.surrender(
            battle.id,
            player.userId
        );

        assert.equal(player.card.hp, 40);

        assert.equal(opponent.card.hp, 70);

        assert.equal(result.loser.card.hp, 40);

        assert.equal(result.winner.card.hp, 70);

        assert.equal(
            player.card.isDefeated(),
            false
        );

        assert.equal(
            opponent.card.isDefeated(),
            false
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        console.log(
            'TEST 61 SUPERATO - HP conservati dopo la resa'
        );

    } finally {

        session.stop();

    }

});

test('Arresto dei timer dopo la resa centralizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        const result = manager.surrender(
            battle.id,
            '1'
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.getRemainingTime(),
            0
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        t.mock.timers.tick(120000);

        assert.deepEqual(
            battle.getResult(),
            result
        );

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        console.log(
            'TEST 62 SUPERATO - Timer arrestati dopo la resa'
        );

    } finally {

        session.stop();

    }

});

test('Tentativo di resa prima dell’avvio', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.throws(

        () => manager.surrender(
            battle.id,
            '1'
        ),

        /Non è possibile arrendersi in questo momento/

    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    assert.equal(battle.turnNumber, 0);

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    console.log(
        'TEST 63 SUPERATO - Resa prima dell’avvio impedita'
    );

});

test('Resa di un giocatore estraneo alla battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const originalDeadline =
            session.turnManager.deadline;

        assert.throws(

            () => manager.surrender(
                battle.id,
                '3'
            ),

            /Giocatore non presente nella battaglia/

        );

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        console.log(
            'TEST 64 SUPERATO - Resa di un estraneo impedita'
        );

    } finally {

        session.stop();

    }

});

test('Resa in una battaglia inesistente', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.surrender(
            'battle-inesistente',
            '1'
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 65 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Tentativo di doppia resa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const originalResult = manager.surrender(
            battle.id,
            '1'
        );

        t.mock.timers.tick(5000);

        assert.throws(

            () => manager.surrender(
                battle.id,
                '1'
            ),

            /Non è possibile arrendersi in questo momento/

        );

        assert.throws(

            () => manager.surrender(
                battle.id,
                '2'
            ),

            /Non è possibile arrendersi in questo momento/

        );

        assert.deepEqual(
            battle.getResult(),
            originalResult
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        console.log(
            'TEST 66 SUPERATO - Doppia resa impedita'
        );

    } finally {

        session.stop();

    }

});

test('Resa centralizzata durante una disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        session.disconnectPlayer('1');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        t.mock.timers.tick(5000);

        assert.throws(

            () => manager.surrender(
                battle.id,
                '1'
            ),

            /Un giocatore disconnesso non può arrendersi/

        );

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        const result = manager.surrender(
            battle.id,
            '2'
        );

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.equal(result.winner.userId, '1');

        assert.equal(result.loser.userId, '2');

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        t.mock.timers.tick(120000);

        assert.deepEqual(
            battle.getResult(),
            result
        );

        console.log(
            'TEST 67 SUPERATO - Resa durante una disconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Isolamento della resa tra battaglie differenti', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        t.mock.timers.tick(5000);

        const currentPlayerB =
            battleB.currentPlayerId;

        const deadlineB =
            sessionB.turnManager.deadline;

        assert.throws(

            () => manager.surrender(
                battleA.id,
                '3'
            ),

            /Giocatore non presente nella battaglia/

        );

        const result = manager.surrender(
            battleA.id,
            '1'
        );

        assert.equal(
            battleA.state,
            BattleState.FINISHED
        );

        assert.equal(result.winner.userId, '2');

        assert.equal(
            sessionA.turnManager.isRunning(),
            false
        );

        assert.equal(
            battleB.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            battleB.currentPlayerId,
            currentPlayerB
        );

        assert.equal(battleB.turnNumber, 1);

        assert.equal(
            sessionB.turnManager.deadline,
            deadlineB
        );

        assert.equal(
            sessionB.turnManager.isRunning(),
            true
        );

        assert.equal(
            sessionB.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        for (const player of battleB.players) {

            assert.equal(player.card.hp, 100);

        }

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        console.log(
            'TEST 68 SUPERATO - Isolamento della resa'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Disconnessione centralizzata di un giocatore', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const result = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(result.battleId, battle.id);

        assert.equal(result.userId, '1');

        assert.equal(result.username, 'Player1');

        assert.equal(result.state, BattleState.PAUSED);

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(battle.getPlayer('1').connected, false);

        assert.equal(battle.getPlayer('2').connected, true);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        assert.equal(
            result.reconnectionDuration,
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(
            result.remainingReconnectionTime,
            BattleConfig.TOTAL_RECONNECTION_TIME_MS
        );

        console.log(
            'TEST 69 SUPERATO - Disconnessione centralizzata'
        );

    } finally {

        session.stop();

    }

});

test('Congelamento del turno dopo disconnessione centralizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        t.mock.timers.tick(10000);

        const originalPlayerId = battle.currentPlayerId;

        const result = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        const expectedRemainingTime =
            BattleConfig.TURN_DURATION_MS - 10000;

        assert.equal(
            result.remainingTurnTime,
            expectedRemainingTime
        );

        t.mock.timers.tick(15000);

        assert.equal(
            session.getRemainingTime(),
            expectedRemainingTime
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            battle.currentPlayerId,
            originalPlayerId
        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(
            session.reconnectionManager.getRemainingTime('1'),
            BattleConfig.RECONNECTION_DURATION_MS - 15000
        );

        console.log(
            'TEST 70 SUPERATO - Tempo del turno congelato'
        );

    } finally {

        session.stop();

    }

});

test('Disconnessione centralizzata duplicata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const firstResult = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        const originalDeadline =
            firstResult.reconnectionDeadline;

        const originalDisconnectedAt =
            battle.getPlayer('1').disconnectedAt;

        t.mock.timers.tick(10000);

        const duplicateResult = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(duplicateResult, null);

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        assert.equal(
            battle.getPlayer('1').disconnectedAt,
            originalDisconnectedAt
        );

        assert.equal(
            session.reconnectionManager.getRemainingTime('1'),
            BattleConfig.RECONNECTION_DURATION_MS - 10000
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            1
        );

        assert.equal(battle.state, BattleState.PAUSED);

        console.log(
            'TEST 71 SUPERATO - Disconnessione duplicata gestita'
        );

    } finally {

        session.stop();

    }

});

test('Disconnessione centralizzata fuori turno', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const currentPlayer = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            currentPlayer.userId
        );

        manager.disconnectPlayer(
            battle.id,
            opponent.userId
        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(currentPlayer.connected, true);

        assert.equal(opponent.connected, false);

        assert.equal(
            battle.currentPlayerId,
            currentPlayer.userId
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.reconnectionManager.hasActiveTimer(
                opponent.userId
            ),
            true
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer(
                currentPlayer.userId
            ),
            false
        );

        console.log(
            'TEST 72 SUPERATO - Disconnessione fuori turno'
        );

    } finally {

        session.stop();

    }

});

test('Disconnessione centralizzata prima dell’avvio', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.throws(

        () => manager.disconnectPlayer(
            battle.id,
            '1'
        ),

        /La battaglia non può essere sospesa/

    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.getPlayer('1').connected, true);

    assert.equal(battle.getPlayer('2').connected, true);

    assert.equal(session.turnManager.isPaused(), false);

    assert.equal(
        session.reconnectionManager.timers.size,
        0
    );

    console.log(
        'TEST 73 SUPERATO - Disconnessione prima dell’avvio rifiutata'
    );

});

test('Disconnessione di un giocatore estraneo alla battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const originalDeadline =
            session.turnManager.deadline;

        assert.throws(

            () => manager.disconnectPlayer(
                battle.id,
                '3'
            ),

            /Giocatore non presente nella battaglia/

        );

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(battle.getPlayer('1').connected, true);

        assert.equal(battle.getPlayer('2').connected, true);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 74 SUPERATO - Disconnessione di un estraneo rifiutata'
        );

    } finally {

        session.stop();

    }

});

test('Disconnessione in una battaglia inesistente', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.disconnectPlayer(
            'battle-inesistente',
            '1'
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        session.battle.getPlayer('1').connected,
        true
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 75 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Conclusione dopo disconnessione centralizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS - 1
        );

        assert.equal(battle.state, BattleState.PAUSED);

        t.mock.timers.tick(1);

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            BattleConfig.TOTAL_RECONNECTION_TIME_MS -
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 76 SUPERATO - Conclusione per disconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Doppia disconnessione centralizzata e annullamento', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(10000);

        manager.disconnectPlayer(battle.id, '2');

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(
            session.reconnectionManager.timers.size,
            2
        );

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS - 10000
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            battle.getPlayer('2').reconnectionExpired,
            false
        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        t.mock.timers.tick(10000);

        assert.equal(battle.state, BattleState.CANCELLED);

        assert.equal(
            battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(
            battle.getPlayer('2').reconnectionExpired,
            true
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        const result = battle.getCancellationResult();

        assert.equal(result.winner, null);

        assert.equal(result.loser, null);

        assert.equal(result.players.length, 2);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 77 SUPERATO - Doppia disconnessione e annullamento'
        );

    } finally {

        session.stop();

    }

});

test('Isolamento delle disconnessioni tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(manager, '1', '2');

    const sessionB = createStartedBattle(manager, '3', '4');

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        t.mock.timers.tick(5000);

        const originalDeadlineB =
            sessionB.turnManager.deadline;

        const originalPlayerB =
            battleB.currentPlayerId;

        assert.throws(

            () => manager.disconnectPlayer(
                battleA.id,
                '3'
            ),

            /Giocatore non presente nella battaglia/

        );

        manager.disconnectPlayer(battleA.id, '1');

        t.mock.timers.tick(10000);

        assert.equal(battleA.state, BattleState.PAUSED);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(
            sessionA.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        assert.equal(
            sessionB.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 15000
        );

        assert.equal(
            sessionB.turnManager.deadline,
            originalDeadlineB
        );

        assert.equal(
            battleB.currentPlayerId,
            originalPlayerB
        );

        assert.equal(
            sessionA.reconnectionManager.timers.size,
            1
        );

        assert.equal(
            sessionB.reconnectionManager.timers.size,
            0
        );

        assert.equal(battleB.getPlayer('3').connected, true);

        assert.equal(battleB.getPlayer('4').connected, true);

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        console.log(
            'TEST 78 SUPERATO - Isolamento delle disconnessioni'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Riconnessione centralizzata di un giocatore', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(10000);

        const result = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(result.battleId, battle.id);

        assert.equal(result.userId, '1');

        assert.equal(result.username, 'Player1');

        assert.equal(result.resumed, true);

        assert.equal(result.state, BattleState.IN_PROGRESS);

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(battle.getPlayer('1').connected, true);

        assert.equal(battle.getPlayer('2').connected, true);

        assert.equal(battle.getPlayer('1').disconnectedAt, null);

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(result.battleResult, null);

        console.log(
            'TEST 79 SUPERATO - Riconnessione centralizzata'
        );

    } finally {

        session.stop();

    }

});

test('Ripristino del turno dopo riconnessione centralizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        t.mock.timers.tick(10000);

        const originalPlayerId = battle.currentPlayerId;

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(15000);

        const result = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        const expectedRemainingTime =
            BattleConfig.TURN_DURATION_MS - 10000;

        assert.equal(
            result.remainingTurnTime,
            expectedRemainingTime
        );

        assert.equal(
            session.getRemainingTime(),
            expectedRemainingTime
        );

        assert.equal(
            result.deadline,
            25000 + expectedRemainingTime
        );

        assert.equal(
            battle.currentPlayerId,
            originalPlayerId
        );

        assert.equal(battle.turnNumber, 1);

        t.mock.timers.tick(5000);

        assert.equal(
            session.getRemainingTime(),
            expectedRemainingTime - 5000
        );

        console.log(
            'TEST 80 SUPERATO - Tempo residuo ripristinato'
        );

    } finally {

        session.stop();

    }

});

test('Aggiornamento del budget dopo riconnessione centralizzata', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(25000);

        const result = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        const expectedBudget =
            BattleConfig.TOTAL_RECONNECTION_TIME_MS - 25000;

        assert.equal(
            result.elapsedReconnectionTime,
            25000
        );

        assert.equal(
            result.remainingReconnectionTime,
            expectedBudget
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            expectedBudget
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            BattleConfig.TOTAL_RECONNECTION_TIME_MS
        );

        console.log(
            'TEST 81 SUPERATO - Budget aggiornato correttamente'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessioni centralizzate con budget cumulativo', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(50000);

        manager.reconnectPlayer(battle.id, '1');

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            70000
        );

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(50000);

        manager.reconnectPlayer(battle.id, '1');

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            20000
        );

        const result = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(
            result.reconnectionDuration,
            20000
        );

        t.mock.timers.tick(15000);

        const reconnectionResult = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(
            reconnectionResult.remainingReconnectionTime,
            5000
        );

        const finalDisconnection = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(
            finalDisconnection.reconnectionDuration,
            5000
        );

        t.mock.timers.tick(5000);

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            0
        );

        console.log(
            'TEST 82 SUPERATO - Budget cumulativo rispettato'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessione centralizzata dopo la scadenza', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battle.state, BattleState.FINISHED);

        const originalResult = battle.getResult();

        assert.throws(

            () => manager.reconnectPlayer(
                battle.id,
                '1'
            ),

            /La battaglia non è sospesa/

        );

        assert.equal(
            battle.getPlayer('1').connected,
            false
        );

        assert.deepEqual(
            battle.getResult(),
            originalResult
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(session.turnManager.isRunning(), false);

        console.log(
            'TEST 83 SUPERATO - Riconnessione tardiva impedita'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessione centralizzata esattamente alla scadenza', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const result = manager.disconnectPlayer(
            battle.id,
            '1'
        );

        t.mock.timers.setTime(
            result.reconnectionDeadline
        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.throws(

            () => manager.reconnectPlayer(
                battle.id,
                '1'
            ),

            /Tempo di riconnessione scaduto/

        );

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 84 SUPERATO - Scadenza esatta rispettata'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessione centralizzata di entrambi i giocatori', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const originalPlayerId = battle.currentPlayerId;

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(10000);

        const firstResult = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(firstResult.resumed, false);

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(battle.getPlayer('1').connected, true);

        assert.equal(battle.getPlayer('2').connected, false);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.reconnectionManager.timers.size,
            1
        );

        t.mock.timers.tick(5000);

        const secondResult = manager.reconnectPlayer(
            battle.id,
            '2'
        );

        assert.equal(secondResult.resumed, true);

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            battle.currentPlayerId,
            originalPlayerId
        );

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            110000
        );

        assert.equal(
            battle.getPlayer('2').remainingReconnectionTime,
            105000
        );

        console.log(
            'TEST 85 SUPERATO - Riconnessione di entrambi'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessione centralizzata duplicata durante la pausa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(10000);

        manager.reconnectPlayer(battle.id, '1');

        const originalBudget =
            battle.getPlayer('1').remainingReconnectionTime;

        const opponentDeadline =
            session.reconnectionManager.getDeadline('2');

        t.mock.timers.tick(5000);

        const duplicateResult = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(duplicateResult, null);

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            originalBudget
        );

        assert.equal(
            session.reconnectionManager.getDeadline('2'),
            opponentDeadline
        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.reconnectionManager.timers.size,
            1
        );

        console.log(
            'TEST 86 SUPERATO - Riconnessione duplicata gestita'
        );

    } finally {

        session.stop();

    }

});

test('Vittoria dopo riconnessione centralizzata in tempo', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(10000);

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS - 10000
        );

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(battle.state, BattleState.PAUSED);

        t.mock.timers.tick(5000);

        const result = manager.reconnectPlayer(
            battle.id,
            '2'
        );

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(result.state, BattleState.FINISHED);

        assert.equal(result.resumed, false);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(
            result.battleResult.reason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(
            result.battleResult.winner.userId,
            '2'
        );

        assert.equal(
            result.battleResult.loser.userId,
            '1'
        );

        assert.equal(
            result.elapsedReconnectionTime,
            55000
        );

        assert.equal(
            result.remainingReconnectionTime,
            65000
        );

        assert.equal(result.deadline, null);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 87 SUPERATO - Vittoria dopo riconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessione di un giocatore estraneo alla battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        assert.throws(

            () => manager.reconnectPlayer(
                battle.id,
                '3'
            ),

            /Giocatore non presente nella battaglia/

        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(battle.getPlayer('1').connected, false);

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        assert.equal(session.turnManager.isPaused(), true);

        console.log(
            'TEST 88 SUPERATO - Riconnessione di un estraneo impedita'
        );

    } finally {

        session.stop();

    }

});

test('Riconnessione in una battaglia inesistente', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.reconnectPlayer(
            'battle-inesistente',
            '1'
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        session.battle.getPlayer('1').connected,
        true
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 89 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Isolamento delle riconnessioni tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(manager, '1', '2');

    const sessionB = createStartedBattle(manager, '3', '4');

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.disconnectPlayer(battleA.id, '1');

        t.mock.timers.tick(5000);

        manager.disconnectPlayer(battleB.id, '3');

        t.mock.timers.tick(5000);

        const originalDeadlineB =
            sessionB.reconnectionManager.getDeadline('3');

        const originalRemainingTimeB =
            sessionB.getRemainingTime();

        assert.throws(

            () => manager.reconnectPlayer(
                battleA.id,
                '3'
            ),

            /Giocatore non presente nella battaglia/

        );

        manager.reconnectPlayer(battleA.id, '1');

        assert.equal(battleA.state, BattleState.IN_PROGRESS);

        assert.equal(battleB.state, BattleState.PAUSED);

        assert.equal(sessionA.turnManager.isRunning(), true);

        assert.equal(sessionB.turnManager.isPaused(), true);

        assert.equal(
            sessionB.getRemainingTime(),
            originalRemainingTimeB
        );

        assert.equal(
            sessionB.reconnectionManager.getDeadline('3'),
            originalDeadlineB
        );

        assert.equal(battleB.getPlayer('3').connected, false);

        assert.equal(
            sessionA.reconnectionManager.timers.size,
            0
        );

        assert.equal(
            sessionB.reconnectionManager.timers.size,
            1
        );

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        console.log(
            'TEST 90 SUPERATO - Isolamento delle riconnessioni'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});


test('Partita completa attraverso il BattleManager', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const firstPlayer = battle.getCurrentPlayer();

        const secondPlayer = battle.getOpponent(
            firstPlayer.userId
        );

        let result = null;

        for (let turn = 1; turn <= 9; turn++) {

            assert.equal(
                battle.state,
                BattleState.IN_PROGRESS
            );

            assert.equal(battle.turnNumber, turn);

            t.mock.timers.tick(1000);

            result = executeCurrentPlayerAttack(
                manager,
                session
            );

            if (turn < 9) {

                assert.equal(result.battleResult, null);

                assert.equal(
                    battle.state,
                    BattleState.IN_PROGRESS
                );

            }

        }

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, firstPlayer.userId);

        assert.equal(battle.loserId, secondPlayer.userId);

        assert.equal(firstPlayer.card.hp, 20);

        assert.equal(secondPlayer.card.hp, 0);

        assert.equal(battle.turnNumber, 9);

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(
            result.battleResult.totalTurns,
            9
        );

        assert.equal(result.deadline, null);

        assert.equal(result.nextTurn, null);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 91 SUPERATO - Partita completa con knockout'
        );

    } finally {

        session.stop();

    }

});

test('Partita completa con disconnessione e riconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const firstPlayerId = battle.firstPlayerId;

        for (let i = 0; i < 4; i++) {

            executeCurrentPlayerAttack(manager, session);

        }

        assert.equal(battle.turnNumber, 5);

        assert.equal(battle.getPlayer('1').card.hp, 60);

        assert.equal(battle.getPlayer('2').card.hp, 60);

        t.mock.timers.tick(5000);

        const originalPlayerId = battle.currentPlayerId;

        const originalRemainingTime =
            session.getRemainingTime();

        manager.disconnectPlayer(battle.id, '1');

        assert.equal(battle.state, BattleState.PAUSED);

        assert.throws(

            () => executeCurrentPlayerAttack(
                manager,
                session
            ),

            /La battaglia non è in corso/

        );

        t.mock.timers.tick(20000);

        const reconnectionResult = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(reconnectionResult.resumed, true);

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(battle.turnNumber, 5);

        assert.equal(
            battle.currentPlayerId,
            originalPlayerId
        );

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        assert.equal(battle.getPlayer('1').card.hp, 60);

        assert.equal(battle.getPlayer('2').card.hp, 60);

        assert.equal(
            battle.getPlayer('1').remainingReconnectionTime,
            BattleConfig.TOTAL_RECONNECTION_TIME_MS - 20000
        );

        let result = null;

        for (let i = 0; i < 5; i++) {

            result = executeCurrentPlayerAttack(
                manager,
                session
            );

        }

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, firstPlayerId);

        assert.equal(battle.turnNumber, 9);

        assert.equal(
            result.battleResult.reason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 92 SUPERATO - Partita completa con riconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Timeout e successiva mossa valida', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const firstPlayer = battle.getCurrentPlayer();

        const secondPlayer = battle.getOpponent(
            firstPlayer.userId
        );

        t.mock.timers.tick(
            BattleConfig.TURN_DURATION_MS
        );

        assert.equal(firstPlayer.consecutiveTimeouts, 1);

        assert.equal(secondPlayer.consecutiveTimeouts, 0);

        assert.equal(battle.turnNumber, 2);

        assert.equal(
            battle.currentPlayerId,
            secondPlayer.userId
        );

        assert.equal(firstPlayer.card.hp, 100);

        assert.equal(secondPlayer.card.hp, 100);

        executeCurrentPlayerAttack(manager, session);

        assert.equal(battle.turnNumber, 3);

        assert.equal(firstPlayer.card.hp, 80);

        assert.equal(firstPlayer.consecutiveTimeouts, 1);

        executeCurrentPlayerAttack(manager, session);

        assert.equal(firstPlayer.consecutiveTimeouts, 0);

        assert.equal(secondPlayer.card.hp, 80);

        assert.equal(battle.turnNumber, 4);

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS
        );

        console.log(
            'TEST 93 SUPERATO - Timeout azzerato dopo mossa valida'
        );

    } finally {

        session.stop();

    }

});

test('Partita conclusa per timeout consecutivi', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const firstPlayer = battle.getCurrentPlayer();

        const secondPlayer = battle.getOpponent(
            firstPlayer.userId
        );

        const maxTimeouts =
            BattleConfig.MAX_CONSECUTIVE_TIMEOUTS;

        for (let i = 1; i <= maxTimeouts; i++) {

            assert.equal(
                battle.currentPlayerId,
                firstPlayer.userId
            );

            t.mock.timers.tick(
                BattleConfig.TURN_DURATION_MS
            );

            assert.equal(
                firstPlayer.consecutiveTimeouts,
                i
            );

            if (i < maxTimeouts) {

                assert.equal(
                    battle.state,
                    BattleState.IN_PROGRESS
                );

                executeCurrentPlayerAttack(
                    manager,
                    session
                );

            }

        }

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, secondPlayer.userId);

        assert.equal(battle.loserId, firstPlayer.userId);

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.TIMEOUT
        );

        assert.equal(firstPlayer.card.hp, 60);

        assert.equal(secondPlayer.card.hp, 100);

        assert.equal(battle.turnNumber, 5);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        const result = battle.getResult();

        assert.equal(
            result.reason,
            BattleFinishReasons.TIMEOUT
        );

        console.log(
            'TEST 94 SUPERATO - Partita conclusa per timeout'
        );

    } finally {

        session.stop();

    }

});

test('Partita conclusa per resa dopo riconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        executeCurrentPlayerAttack(manager, session);

        executeCurrentPlayerAttack(manager, session);

        assert.equal(battle.turnNumber, 3);

        manager.disconnectPlayer(battle.id, '1');

        t.mock.timers.tick(10000);

        manager.reconnectPlayer(battle.id, '1');

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        const result = manager.surrender(
            battle.id,
            '1'
        );

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(result.winner.userId, '2');

        assert.equal(result.loser.userId, '1');

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(result.winner.card.hp, 80);

        assert.equal(result.loser.card.hp, 80);

        assert.equal(result.totalTurns, 3);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 95 SUPERATO - Resa dopo riconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Partita conclusa per mancata riconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        for (let i = 0; i < 4; i++) {

            executeCurrentPlayerAttack(manager, session);

        }

        assert.equal(battle.turnNumber, 5);

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, '1');

        assert.equal(battle.loserId, '2');

        assert.equal(
            battle.finishReason,
            BattleFinishReasons.DISCONNECTION
        );

        const result = battle.getResult();

        assert.equal(result.winner.card.hp, 60);

        assert.equal(result.loser.card.hp, 60);

        assert.equal(result.totalTurns, 5);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 96 SUPERATO - Partita conclusa per disconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Partita annullata per doppia disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        executeCurrentPlayerAttack(manager, session);

        executeCurrentPlayerAttack(manager, session);

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        assert.equal(battle.state, BattleState.PAUSED);

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battle.state, BattleState.CANCELLED);

        assert.equal(
            battle.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(battle.winnerId, null);

        assert.equal(battle.loserId, null);

        const result = battle.getCancellationResult();

        assert.equal(result.winner, null);

        assert.equal(result.loser, null);

        assert.equal(result.totalTurns, 3);

        assert.equal(result.players.length, 2);

        for (const player of result.players) {

            assert.equal(player.deposited, true);

            assert.equal(player.card.hp, 80);

        }

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 97 SUPERATO - Partita annullata senza vincitore'
        );

    } finally {

        session.stop();

    }

});

test('Tre battaglie contemporanee con esiti differenti', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(manager, '1', '2');

    const sessionB = createStartedBattle(manager, '3', '4');

    const sessionC = createStartedBattle(manager, '5', '6');

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    const battleC = sessionC.battle;

    try {

        assert.equal(manager.getBattleCount(), 3);

        assert.equal(manager.getPlayerCount(), 6);

        executeCurrentPlayerAttack(manager, sessionA);

        executeCurrentPlayerAttack(manager, sessionB);

        executeCurrentPlayerAttack(manager, sessionC);

        manager.disconnectPlayer(battleC.id, '5');

        manager.disconnectPlayer(battleC.id, '6');

        assert.equal(battleA.state, BattleState.IN_PROGRESS);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(battleC.state, BattleState.PAUSED);

        manager.surrender(battleB.id, '3');

        assert.equal(battleB.state, BattleState.FINISHED);

        assert.equal(battleB.winnerId, '4');

        assert.equal(battleA.state, BattleState.IN_PROGRESS);

        assert.equal(battleC.state, BattleState.PAUSED);

        for (let i = 0; i < 8; i++) {

            executeCurrentPlayerAttack(manager, sessionA);

        }

        assert.equal(battleA.state, BattleState.FINISHED);

        assert.equal(
            battleA.finishReason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(
            battleB.finishReason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(battleC.state, BattleState.PAUSED);

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battleC.state, BattleState.CANCELLED);

        assert.equal(
            battleC.cancelReason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(battleC.winnerId, null);

        assert.equal(battleC.loserId, null);

        for (const session of [
            sessionA,
            sessionB,
            sessionC
        ]) {

            assert.equal(
                session.turnManager.isRunning(),
                false
            );

            assert.equal(
                session.turnManager.isPaused(),
                false
            );

            assert.equal(
                session.reconnectionManager.timers.size,
                0
            );

        }

        assert.equal(manager.getBattleCount(), 3);

        assert.equal(manager.getPlayerCount(), 6);

        console.log(
            'TEST 98 SUPERATO - Tre battaglie con esiti indipendenti'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

        sessionC.stop();

    }

});

test('Protezione del risultato di una battaglia conclusa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const originalResult = manager.surrender(
            battle.id,
            '1'
        );

        assert.throws(

            () => manager.startBattle(battle.id),

            /Il lancio della moneta non è consentito/

        );

        assert.throws(

            () => manager.executeMove(
                battle.id,
                '2',
                'attack2',
                1
            ),

            /La battaglia non è in corso/

        );

        assert.throws(

            () => manager.surrender(battle.id, '2'),

            /Non è possibile arrendersi in questo momento/

        );

        assert.throws(

            () => manager.disconnectPlayer(battle.id, '2'),

            /La battaglia non può essere sospesa/

        );

        assert.throws(

            () => manager.reconnectPlayer(battle.id, '1'),

            /La battaglia non è sospesa/

        );

        t.mock.timers.tick(180000);

        assert.deepEqual(
            battle.getResult(),
            originalResult
        );

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 99 SUPERATO - Risultato finale protetto'
        );

    } finally {

        session.stop();

    }

});

test('Coerenza delle registrazioni dopo la conclusione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(manager, '1', '2');

    const sessionB = createStartedBattle(manager, '3', '4');

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.surrender(battleA.id, '1');

        assert.equal(battleA.state, BattleState.FINISHED);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(manager.hasBattle(battleA.id), true);

        assert.equal(manager.hasBattle(battleB.id), true);

        assert.equal(manager.getBattle(battleA.id), sessionA);

        assert.equal(manager.getBattle(battleB.id), sessionB);

        assert.equal(manager.getBattleByPlayer('1'), sessionA);

        assert.equal(manager.getBattleByPlayer('2'), sessionA);

        assert.equal(manager.getBattleByPlayer('3'), sessionB);

        assert.equal(manager.getBattleByPlayer('4'), sessionB);

        for (const userId of ['1', '2', '3', '4']) {

            assert.equal(
                manager.isPlayerInBattle(userId),
                true
            );

        }

        assert.throws(

            () => manager.createBattle(
                createPlayer('1'),
                createPlayer('5')
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

        assert.equal(
            manager.isPlayerInBattle('5'),
            false
        );

        assert.equal(
            manager.getBattleByPlayer('5'),
            null
        );

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        for (const [battleId, session] of manager.battles) {

            assert.equal(session.battle.id, battleId);

            for (const player of session.battle.players) {

                assert.equal(
                    manager.playerBattles.get(player.userId),
                    battleId
                );

            }

        }

        for (const [userId, battleId] of manager.playerBattles) {

            const session = manager.getBattle(battleId);

            assert.notEqual(session, null);

            assert.equal(
                session.battle.getPlayer(userId).userId,
                userId
            );

        }

        console.log(
            'TEST 100 SUPERATO - Coerenza delle registrazioni'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});


test('Battaglia in attesa dei depositi non conclusa', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.isConcluded(), false);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        false
    );

    console.log(
        'TEST 101 SUPERATO - Battaglia in attesa non conclusa'
    );

});

test('Battaglia in fase COIN_TOSS non conclusa', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.confirmDeposit(battle.id, '2');

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.equal(battle.isConcluded(), false);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        false
    );

    console.log(
        'TEST 102 SUPERATO - Battaglia COIN_TOSS non conclusa'
    );

});
test('Battaglia in corso non conclusa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(battle.isConcluded(), false);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        console.log(
            'TEST 103 SUPERATO - Battaglia in corso non conclusa'
        );

    } finally {

        session.stop();

    }

});

test('Battaglia sospesa non conclusa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(battle.isConcluded(), false);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        console.log(
            'TEST 104 SUPERATO - Battaglia sospesa non conclusa'
        );

    } finally {

        session.stop();

    }

});

test('Identificazione di una battaglia FINISHED', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.isConcluded(), true);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(manager.hasBattle(battle.id), true);

        assert.equal(manager.isPlayerInBattle('1'), true);

        assert.equal(manager.isPlayerInBattle('2'), true);

        console.log(
            'TEST 105 SUPERATO - Battaglia FINISHED identificata'
        );

    } finally {

        session.stop();

    }

});

test('Identificazione di una battaglia SETTLED', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        // Simulazione dello stato dopo il trasferimento NFT.
        battle.state = BattleState.SETTLED;

        assert.equal(battle.isConcluded(), true);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        assert.equal(manager.hasBattle(battle.id), true);

        console.log(
            'TEST 106 SUPERATO - Battaglia SETTLED identificata'
        );

    } finally {

        session.stop();

    }

});

test('Identificazione di una battaglia CANCELLED', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    battle.cancel();

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(battle.isConcluded(), true);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        true
    );

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    assert.equal(battle.getPlayer('1').deposited, true);

    assert.equal(battle.getPlayer('2').deposited, false);

    assert.equal(manager.hasBattle(battle.id), true);

    console.log(
        'TEST 107 SUPERATO - Battaglia CANCELLED identificata'
    );

});

test('Verifica conclusione di una battaglia inesistente', () => {

    const manager = new BattleManager();

    assert.throws(

        () => manager.isBattleConcluded(
            'battle-inesistente'
        ),

        /Battaglia non trovata/

    );

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    console.log(
        'TEST 108 SUPERATO - Battaglia inesistente gestita'
    );

});
test('Recupero centralizzato del risultato FINISHED', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const surrenderResult = manager.surrender(
            battle.id,
            '1'
        );

        const result = manager.getBattleResult(
            battle.id
        );

        assert.deepEqual(result, surrenderResult);

        assert.deepEqual(result, battle.getFinalResult());

        assert.equal(result.battleId, battle.id);

        assert.equal(result.state, BattleState.FINISHED);

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(result.winner.userId, '2');

        assert.equal(result.loser.userId, '1');

        assert.equal(result.winner.tokenId, '2');

        assert.equal(result.loser.tokenId, '1');

        console.log(
            'TEST 109 SUPERATO - Recupero risultato FINISHED'
        );

    } finally {

        session.stop();

    }

});

test('Recupero centralizzato del risultato SETTLED', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        const originalResult = manager.surrender(
            battle.id,
            '1'
        );

        // Simulazione esclusivamente per il test.
        battle.state = BattleState.SETTLED;

        const result = manager.getBattleResult(
            battle.id
        );

        assert.equal(result.state, BattleState.SETTLED);

        assert.deepEqual(
            result,
            {
                ...originalResult,
                state: BattleState.SETTLED
            }
        );

        assert.equal(result.winner.userId, '2');

        assert.equal(result.loser.userId, '1');

        assert.equal(manager.hasBattle(battle.id), true);

        console.log(
            'TEST 111 SUPERATO - Recupero risultato SETTLED'
        );

    } finally {

        session.stop();

    }

});

test('Recupero centralizzato del risultato CANCELLED', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    const cancellationResult = battle.cancel();

    const result = manager.getBattleResult(
        battle.id
    );

    assert.deepEqual(result, cancellationResult);

    assert.equal(result.state, BattleState.CANCELLED);

    assert.equal(
        result.reason,
        BattleCancelReasons.DEPOSIT_CANCELLED
    );

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.equal(result.totalTurns, 0);

    assert.equal(result.players.length, 2);

    const player1 = result.players.find(
        player => player.userId === '1'
    );

    const player2 = result.players.find(
        player => player.userId === '2'
    );

    assert.equal(player1.deposited, true);

    assert.equal(player2.deposited, false);

    assert.equal(player1.tokenId, '1');

    assert.equal(player1.walletAddress, 'wallet1');

    console.log(
        'TEST 112 SUPERATO - Recupero risultato annullamento'
    );

});

test('Recupero risultato dopo doppia disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        const result = manager.getBattleResult(
            battle.id
        );

        assert.equal(result.state, BattleState.CANCELLED);

        assert.equal(
            result.reason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(result.winner, null);

        assert.equal(result.loser, null);

        assert.equal(result.players.length, 2);

        for (const player of result.players) {

            assert.equal(player.deposited, true);

        }

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 113 SUPERATO - Risultato doppia disconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Recupero risultato prima dell’avvio impedito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.throws(

        () => manager.getBattleResult(battle.id),

        /La battaglia non è ancora conclusa/

    );

    manager.confirmDeposit(battle.id, '1');

    manager.confirmDeposit(battle.id, '2');

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.throws(

        () => manager.getBattleResult(battle.id),

        /La battaglia non è ancora conclusa/

    );

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    assert.equal(battle.turnNumber, 0);

    console.log(
        'TEST 114 SUPERATO - Recupero prima dell’avvio impedito'
    );

});

test('Recupero risultato durante il combattimento impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        executeCurrentPlayerAttack(manager, session);

        const originalDeadline =
            session.turnManager.deadline;

        assert.throws(

            () => manager.getBattleResult(battle.id),

            /La battaglia non è ancora conclusa/

        );

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(battle.turnNumber, 2);

        assert.equal(battle.winnerId, null);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(session.turnManager.isRunning(), true);

        console.log(
            'TEST 115 SUPERATO - Recupero durante il combattimento impedito'
        );

    } finally {

        session.stop();

    }

});

test('Recupero risultato durante una sospensione impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        const originalRemainingTime =
            session.getRemainingTime();

        assert.throws(

            () => manager.getBattleResult(battle.id),

            /La battaglia non è ancora conclusa/

        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        assert.equal(battle.winnerId, null);

        console.log(
            'TEST 116 SUPERATO - Recupero durante la sospensione impedito'
        );

    } finally {

        session.stop();

    }

});

test('Recupero ripetuto del risultato finale', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        const firstResult = manager.getBattleResult(
            battle.id
        );

        t.mock.timers.tick(10000);

        const secondResult = manager.getBattleResult(
            battle.id
        );

        const thirdResult = manager.getBattleResult(
            battle.id
        );

        assert.deepEqual(firstResult, secondResult);

        assert.deepEqual(secondResult, thirdResult);

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 117 SUPERATO - Recupero ripetuto senza modifiche'
        );

    } finally {

        session.stop();

    }

});

test('Isolamento del recupero dei risultati', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(manager, '1', '2');

    const sessionB = createStartedBattle(manager, '3', '4');

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.surrender(battleA.id, '1');

        assert.throws(

            () => manager.getBattleResult(
                'battle-inesistente'
            ),

            /Battaglia non trovata/

        );

        assert.throws(

            () => manager.getBattleResult(battleB.id),

            /La battaglia non è ancora conclusa/

        );

        const resultA = manager.getBattleResult(
            battleA.id
        );

        assert.equal(resultA.winner.userId, '2');

        manager.surrender(battleB.id, '4');

        const resultB = manager.getBattleResult(
            battleB.id
        );

        assert.equal(resultB.winner.userId, '3');

        assert.equal(resultA.battleId, battleA.id);

        assert.equal(resultB.battleId, battleB.id);

        assert.notEqual(resultA.battleId, resultB.battleId);

        assert.deepEqual(
            manager.getBattleResult(battleA.id),
            resultA
        );

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        console.log(
            'TEST 118 SUPERATO - Isolamento dei risultati'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Annullamento centralizzato senza depositi', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const result = manager.cancelBattle(battle.id);

    assert.equal(result.battleId, battle.id);

    assert.equal(result.state, BattleState.CANCELLED);

    assert.equal(
        result.reason,
        BattleCancelReasons.DEPOSIT_CANCELLED
    );

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.equal(result.totalTurns, 0);

    assert.equal(result.players.length, 2);

    for (const player of result.players) {

        assert.equal(player.deposited, false);

    }

    assert.equal(battle.currentPlayerId, null);

    assert.equal(battle.finishedAt instanceof Date, true);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        true
    );

    assert.equal(session.turnManager.isRunning(), false);

    assert.equal(session.turnManager.isPaused(), false);

    assert.equal(
        session.reconnectionManager.timers.size,
        0
    );

    console.log(
        'TEST 119 SUPERATO - Annullamento senza depositi'
    );

});

test('Annullamento con deposito del primo giocatore', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    const result = manager.cancelBattle(battle.id);

    const player1 = result.players.find(
        player => player.userId === '1'
    );

    const player2 = result.players.find(
        player => player.userId === '2'
    );

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(player1.deposited, true);

    assert.equal(player2.deposited, false);

    assert.equal(player1.tokenId, '1');

    assert.equal(player1.walletAddress, 'wallet1');

    assert.equal(
        battle.getPlayer('1').deposited,
        true
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.deepEqual(
        manager.getBattleResult(battle.id),
        result
    );

    console.log(
        'TEST 120 SUPERATO - Annullamento con primo deposito'
    );

});

test('Annullamento con deposito del secondo giocatore', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '2');

    const result = manager.cancelBattle(battle.id);

    const player1 = result.players.find(
        player => player.userId === '1'
    );

    const player2 = result.players.find(
        player => player.userId === '2'
    );

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(player1.deposited, false);

    assert.equal(player2.deposited, true);

    assert.equal(player2.tokenId, '2');

    assert.equal(player2.walletAddress, 'wallet2');

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    console.log(
        'TEST 121 SUPERATO - Annullamento con secondo deposito'
    );

});

test('Annullamento dopo entrambi i depositi impedito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.confirmDeposit(battle.id, '2');

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.throws(

        () => manager.cancelBattle(battle.id),

        /La battaglia non può essere annullata/

    );

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.equal(battle.areBothDeposited(), true);

    assert.equal(battle.finishedAt, null);

    assert.equal(battle.cancelReason, null);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        false
    );

    console.log(
        'TEST 122 SUPERATO - Annullamento dopo i depositi impedito'
    );

});

test('Annullamento durante il combattimento impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalPlayerId =
            battle.currentPlayerId;

        assert.throws(

            () => manager.cancelBattle(battle.id),

            /La battaglia non può essere annullata/

        );

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(battle.turnNumber, 1);

        assert.equal(
            battle.currentPlayerId,
            originalPlayerId
        );

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        executeCurrentPlayerAttack(manager, session);

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 123 SUPERATO - Combattimento protetto dall’annullamento'
        );

    } finally {

        session.stop();

    }

});

test('Annullamento manuale durante una sospensione impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        const originalRemainingTime =
            session.getRemainingTime();

        assert.throws(

            () => manager.cancelBattle(battle.id),

            /La battaglia non può essere annullata/

        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        t.mock.timers.tick(10000);

        const result = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(result.resumed, true);

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        console.log(
            'TEST 124 SUPERATO - Battaglia sospesa protetta'
        );

    } finally {

        session.stop();

    }

});

test('Annullamento duplicato della stessa battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    const originalResult = manager.cancelBattle(
        battle.id
    );

    const originalFinishedAt = battle.finishedAt;

    t.mock.timers.tick(10000);

    assert.throws(

        () => manager.cancelBattle(battle.id),

        /La battaglia non può essere annullata/

    );

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(battle.finishedAt, originalFinishedAt);

    assert.deepEqual(
        manager.getBattleResult(battle.id),
        originalResult
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 126 SUPERATO - Annullamento duplicato impedito'
    );

});

test('Annullamento di una battaglia inesistente', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.cancelBattle(
            'battle-inesistente'
        ),

        /Battaglia non trovata/

    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 127 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Isolamento dell’annullamento tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.confirmDeposit(battleA.id, '1');

        t.mock.timers.tick(5000);

        const originalDeadlineB =
            sessionB.turnManager.deadline;

        manager.cancelBattle(battleA.id);

        assert.equal(battleA.state, BattleState.CANCELLED);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(sessionB.turnManager.isRunning(), true);

        assert.equal(
            sessionB.turnManager.deadline,
            originalDeadlineB
        );

        assert.equal(
            sessionB.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        assert.equal(
            battleA.getPlayer('1').deposited,
            true
        );

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        assert.equal(
            manager.getBattleByPlayer('1'),
            sessionA
        );

        assert.equal(
            manager.getBattleByPlayer('2'),
            sessionA
        );

        assert.equal(
            manager.getBattleByPlayer('3'),
            sessionB
        );

        assert.equal(
            manager.getBattleByPlayer('4'),
            sessionB
        );

        assert.throws(

            () => manager.createBattle(
                createPlayer('1'),
                createPlayer('5')
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

        assert.equal(
            manager.isPlayerInBattle('5'),
            false
        );

        executeCurrentPlayerAttack(manager, sessionB);

        assert.equal(battleB.turnNumber, 2);

        console.log(
            'TEST 128 SUPERATO - Isolamento dell’annullamento'
        );

    } finally {
        sessionA.stop();
        sessionB.stop();
    }

});

test('Inizializzazione della data di settlement', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(battle.settledAt, null);

    assert.equal(battle.finishedAt, null);

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    console.log(
        'TEST 129 SUPERATO - Inizializzazione settledAt'
    );

});

test('Conferma delle operazioni finali della battaglia', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(battle.settledAt, null);

        t.mock.timers.tick(5000);

        const result = manager.confirmSettlement(
            battle.id
        );

        assert.equal(battle.state, BattleState.SETTLED);

        assert.equal(result.state, BattleState.SETTLED);

        assert.equal(result.battleId, battle.id);

        assert.equal(result.winner.userId, '2');

        assert.equal(result.loser.userId, '1');

        assert.equal(battle.settledAt instanceof Date, true);

        assert.equal(battle.settledAt.getTime(), 5000);

        assert.deepEqual(
            result.settledAt,
            battle.settledAt
        );

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        console.log(
            'TEST 130 SUPERATO - Transizione FINISHED SETTLED'
        );

    } finally {

        session.stop();

    }

});
test('Conservazione del risultato dopo il settlement', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        for (let i = 0; i < 9; i++) {

            executeCurrentPlayerAttack(manager, session);

        }

        const originalResult = manager.getBattleResult(
            battle.id
        );

        assert.equal(
            originalResult.reason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(originalResult.settledAt, null);

        t.mock.timers.tick(10000);

        const settledResult = manager.confirmSettlement(
            battle.id
        );

        assert.deepEqual(

            settledResult,

            {
                ...originalResult,
                state: BattleState.SETTLED,
                settledAt: new Date(10000)
            }

        );

        assert.equal(settledResult.winner.card.hp, 20);

        assert.equal(settledResult.loser.card.hp, 0);

        assert.equal(settledResult.totalTurns, 9);

        assert.deepEqual(
            manager.getBattleResult(battle.id),
            settledResult
        );

        console.log(
            'TEST 131 SUPERATO - Risultato originale conservato'
        );

    } finally {

        session.stop();

    }

});
test('Distinzione tra conclusione e settlement', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        t.mock.timers.tick(10000);

        manager.surrender(battle.id, '1');

        assert.equal(battle.finishedAt.getTime(), 10000);

        assert.equal(battle.settledAt, null);

        t.mock.timers.tick(15000);

        manager.confirmSettlement(battle.id);

        assert.equal(battle.finishedAt.getTime(), 10000);

        assert.equal(battle.settledAt.getTime(), 25000);

        const elapsedTime =

            battle.settledAt.getTime() -

            battle.finishedAt.getTime();

        assert.equal(elapsedTime, 15000);

        console.log(
            'TEST 132 SUPERATO - Date di conclusione distinte'
        );

    } finally {

        session.stop();

    }

});
test('Conferma duplicata del settlement', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        t.mock.timers.tick(5000);

        const firstResult = manager.confirmSettlement(
            battle.id
        );

        const originalSettledAt =
            battle.settledAt.getTime();

        t.mock.timers.tick(20000);

        const secondResult = manager.confirmSettlement(
            battle.id
        );

        assert.equal(battle.state, BattleState.SETTLED);

        assert.equal(
            battle.settledAt.getTime(),
            originalSettledAt
        );

        assert.deepEqual(firstResult, secondResult);

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 133 SUPERATO - Conferma idempotente'
        );

    } finally {

        session.stop();

    }

});
test('Settlement prima dell’avvio impedito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.throws(

        () => manager.confirmSettlement(battle.id),

        /Le operazioni finali della battaglia non possono essere confermate/

    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.settledAt, null);

    manager.confirmDeposit(battle.id, '1');

    manager.confirmDeposit(battle.id, '2');

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.throws(

        () => manager.confirmSettlement(battle.id),

        /Le operazioni finali della battaglia non possono essere confermate/

    );

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.equal(battle.settledAt, null);

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    console.log(
        'TEST 134 SUPERATO - Settlement prematuro impedito'
    );

});
test('Settlement durante il combattimento impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        assert.throws(

            () => manager.confirmSettlement(battle.id),

            /Le operazioni finali della battaglia non possono essere confermate/

        );

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(battle.settledAt, null);

        assert.equal(battle.winnerId, null);

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(
            session.getRemainingTime(),
            BattleConfig.TURN_DURATION_MS - 5000
        );

        executeCurrentPlayerAttack(manager, session);

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 135 SUPERATO - Combattimento protetto dal settlement'
        );

    } finally {

        session.stop();

    }

});
test('Settlement durante una sospensione impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        assert.throws(

            () => manager.confirmSettlement(battle.id),

            /Le operazioni finali della battaglia non possono essere confermate/

        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(battle.settledAt, null);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        t.mock.timers.tick(10000);

        const result = manager.reconnectPlayer(
            battle.id,
            '1'
        );

        assert.equal(result.resumed, true);

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        console.log(
            'TEST 136 SUPERATO - Battaglia sospesa protetta'
        );

    } finally {

        session.stop();

    }

});
test('Settlement di una battaglia annullata impedito', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    const originalResult = manager.cancelBattle(
        battle.id
    );

    assert.throws(

        () => manager.confirmSettlement(battle.id),

        /Le operazioni finali della battaglia non possono essere confermate/

    );

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(battle.settledAt, null);

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    assert.equal(
        battle.getPlayer('1').deposited,
        true
    );

    assert.deepEqual(
        manager.getBattleResult(battle.id),
        originalResult
    );

    console.log(
        'TEST 137 SUPERATO - Annullamento protetto dal settlement'
    );

}); 
test('Isolamento del settlement tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(manager, '1', '2');

    const sessionB = createStartedBattle(manager, '3', '4');

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.surrender(battleA.id, '1');

        assert.throws(

            () => manager.confirmSettlement(
                'battle-inesistente'
            ),

            /Battaglia non trovata/

        );

        t.mock.timers.tick(5000);

        const originalDeadlineB =
            sessionB.turnManager.deadline;

        const result = manager.confirmSettlement(
            battleA.id
        );

        assert.equal(result.state, BattleState.SETTLED);

        assert.equal(battleA.state, BattleState.SETTLED);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(battleB.settledAt, null);

        assert.equal(sessionA.turnManager.isRunning(), false);

        assert.equal(sessionA.turnManager.isPaused(), false);

        assert.equal(
            sessionA.reconnectionManager.timers.size,
            0
        );

        assert.equal(sessionB.turnManager.isRunning(), true);

        assert.equal(
            sessionB.turnManager.deadline,
            originalDeadlineB
        );

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        assert.equal(
            manager.getBattleByPlayer('1'),
            sessionA
        );

        assert.equal(
            manager.getBattleByPlayer('3'),
            sessionB
        );

        executeCurrentPlayerAttack(manager, sessionB);

        assert.equal(battleB.turnNumber, 2);

        console.log(
            'TEST 138 SUPERATO - Isolamento del settlement'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Inizializzazione delle proprietà di restituzione', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(battle.refundedAt, null);

    assert.equal(battle.getPlayer('1').refunded, false);

    assert.equal(battle.getPlayer('2').refunded, false);

    assert.equal(
        manager.areRefundsCompleted(battle.id),
        false
    );

    console.log(
        'TEST 139 SUPERATO - Inizializzazione restituzioni'
    );

});

test('Annullamento senza restituzioni necessarie', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const result = manager.cancelBattle(battle.id);

    assert.equal(result.state, BattleState.CANCELLED);

    assert.equal(result.pendingRefunds, 0);

    assert.equal(result.refundsCompleted, true);

    assert.equal(result.refundedAt, null);

    assert.equal(
        manager.areRefundsCompleted(battle.id),
        true
    );

    assert.deepEqual(battle.getPendingRefunds(), []);

    console.log(
        'TEST 140 SUPERATO - Nessuna restituzione necessaria'
    );

});

test('Restituzione di un singolo NFT depositato', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    const cancellationResult = manager.cancelBattle(
        battle.id
    );

    assert.equal(cancellationResult.pendingRefunds, 1);

    assert.equal(
        cancellationResult.refundsCompleted,
        false
    );

    t.mock.timers.tick(5000);

    const result = manager.confirmRefund(
        battle.id,
        '1'
    );

    assert.equal(result.state, BattleState.CANCELLED);

    assert.equal(result.pendingRefunds, 0);

    assert.equal(result.refundsCompleted, true);

    assert.equal(result.refundedAt.getTime(), 5000);

    assert.equal(battle.getPlayer('1').deposited, true);

    assert.equal(battle.getPlayer('1').refunded, true);

    assert.equal(battle.getPlayer('2').refunded, false);

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.equal(result.finishedAt.getTime(), 0);

    assert.equal(
        manager.areRefundsCompleted(battle.id),
        true
    );

    console.log(
        'TEST 141 SUPERATO - Restituzione singolo NFT'
    );

});

test('Restituzione parziale dopo doppia disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battle.state, BattleState.CANCELLED);

        assert.equal(battle.getPendingRefunds().length, 2);

        t.mock.timers.tick(5000);

        const result = manager.confirmRefund(
            battle.id,
            '1'
        );

        assert.equal(result.pendingRefunds, 1);

        assert.equal(result.refundsCompleted, false);

        assert.equal(result.refundedAt, null);

        assert.equal(battle.getPlayer('1').refunded, true);

        assert.equal(battle.getPlayer('2').refunded, false);

        assert.equal(
            battle.getPendingRefunds()[0].userId,
            '2'
        );

        assert.equal(
            manager.areRefundsCompleted(battle.id),
            false
        );

        console.log(
            'TEST 142 SUPERATO - Restituzione parziale'
        );

    } finally {

        session.stop();

    }

});

test('Restituzione completa dopo doppia disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(manager, '1', '2');

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        const originalResult = manager.getBattleResult(
            battle.id
        );

        assert.equal(originalResult.pendingRefunds, 2);

        t.mock.timers.tick(5000);

        manager.confirmRefund(battle.id, '2');

        assert.equal(battle.refundedAt, null);

        t.mock.timers.tick(10000);

        const result = manager.confirmRefund(
            battle.id,
            '1'
        );

        assert.equal(result.state, BattleState.CANCELLED);

        assert.equal(
            result.reason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(result.pendingRefunds, 0);

        assert.equal(result.refundsCompleted, true);

        assert.equal(
            result.refundedAt.getTime(),
            BattleConfig.RECONNECTION_DURATION_MS + 15000
        );

        assert.equal(battle.getPlayer('1').refunded, true);

        assert.equal(battle.getPlayer('2').refunded, true);

        assert.equal(battle.getPlayer('1').deposited, true);

        assert.equal(battle.getPlayer('2').deposited, true);

        assert.deepEqual(
            result.finishedAt,
            originalResult.finishedAt
        );

        assert.equal(result.totalTurns, originalResult.totalTurns);

        assert.equal(result.winner, null);

        assert.equal(result.loser, null);

        assert.deepEqual(
            manager.getBattleResult(battle.id),
            result
        );

        console.log(
            'TEST 143 SUPERATO - Restituzione completa'
        );

    } finally {

        session.stop();

    }

});

test('Conferma duplicata della restituzione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.cancelBattle(battle.id);

    t.mock.timers.tick(5000);

    const firstResult = manager.confirmRefund(
        battle.id,
        '1'
    );

    t.mock.timers.tick(20000);

    const secondResult = manager.confirmRefund(
        battle.id,
        '1'
    );

    assert.deepEqual(firstResult, secondResult);

    assert.equal(battle.refundedAt.getTime(), 5000);

    assert.equal(battle.getPlayer('1').refunded, true);

    assert.equal(secondResult.pendingRefunds, 0);

    assert.equal(secondResult.refundsCompleted, true);

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 144 SUPERATO - Restituzione idempotente'
    );

});

test('Restituzione di un NFT non depositato impedita', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.cancelBattle(battle.id);

    const originalResult = manager.getBattleResult(
        battle.id
    );

    assert.throws(

        () => manager.confirmRefund(battle.id, '2'),

        /Il giocatore non ha depositato alcun NFT/

    );

    assert.equal(battle.getPlayer('2').refunded, false);

    assert.equal(battle.getPendingRefunds().length, 1);

    assert.equal(battle.refundedAt, null);

    assert.deepEqual(
        manager.getBattleResult(battle.id),
        originalResult
    );

    console.log(
        'TEST 145 SUPERATO - Restituzione senza deposito impedita'
    );

});

test('Restituzione in stati non validi impedita', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const verifyRefundRejected = () => {

        assert.throws(

            () => manager.confirmRefund(battle.id, '1'),

            /La restituzione degli NFT non può essere confermata/

        );

        assert.equal(battle.refundedAt, null);

        assert.equal(battle.getPlayer('1').refunded, false);

        assert.equal(
            manager.areRefundsCompleted(battle.id),
            false
        );

    };

    try {

        // WAITING_FOR_DEPOSITS

        verifyRefundRejected();

        manager.confirmDeposit(battle.id, '1');

        manager.confirmDeposit(battle.id, '2');

        // COIN_TOSS

        assert.equal(battle.state, BattleState.COIN_TOSS);

        verifyRefundRejected();

        manager.startBattle(battle.id);

        // IN_PROGRESS

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        verifyRefundRejected();

        assert.equal(session.turnManager.isRunning(), true);

        manager.disconnectPlayer(battle.id, '1');

        // PAUSED

        assert.equal(battle.state, BattleState.PAUSED);

        verifyRefundRejected();

        assert.equal(session.turnManager.isPaused(), true);

        manager.reconnectPlayer(battle.id, '1');

        manager.surrender(battle.id, '1');

        // FINISHED

        assert.equal(battle.state, BattleState.FINISHED);

        verifyRefundRejected();

        manager.confirmSettlement(battle.id);

        // SETTLED

        assert.equal(battle.state, BattleState.SETTLED);

        verifyRefundRejected();

        console.log(
            'TEST 146 SUPERATO - Stati non validi protetti'
        );

    } finally {

        session.stop();

    }

});

test('Restituzione con identificativi non validi', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.cancelBattle(battle.id);

    const originalResult = manager.getBattleResult(
        battle.id
    );

    assert.throws(

        () => manager.confirmRefund(battle.id, '99'),

        /Giocatore non presente nella battaglia/

    );

    assert.throws(

        () => manager.confirmRefund('battle-inesistente', '1'),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.areRefundsCompleted('battle-inesistente'),

        /Battaglia non trovata/

    );

    assert.deepEqual(
        manager.getBattleResult(battle.id),
        originalResult
    );

    assert.equal(battle.getPendingRefunds().length, 1);

    assert.equal(battle.getPlayer('1').refunded, false);

    console.log(
        'TEST 147 SUPERATO - Identificativi non validi'
    );

});

test('Isolamento delle restituzioni tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.confirmDeposit(battleA.id, '1');

        manager.cancelBattle(battleA.id);

        t.mock.timers.tick(5000);

        const originalDeadlineB =
            sessionB.turnManager.deadline;

        const result = manager.confirmRefund(
            battleA.id,
            '1'
        );

        assert.equal(result.refundsCompleted, true);

        assert.equal(battleA.state, BattleState.CANCELLED);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(battleB.refundedAt, null);

        assert.equal(battleB.getPlayer('3').refunded, false);

        assert.equal(battleB.getPlayer('4').refunded, false);

        assert.equal(sessionA.turnManager.isRunning(), false);

        assert.equal(sessionA.turnManager.isPaused(), false);

        assert.equal(
            sessionA.reconnectionManager.timers.size,
            0
        );

        assert.equal(sessionB.turnManager.isRunning(), true);

        assert.equal(
            sessionB.turnManager.deadline,
            originalDeadlineB
        );

        assert.equal(manager.getBattleCount(), 2);

        assert.equal(manager.getPlayerCount(), 4);

        assert.equal(
            manager.getBattleByPlayer('1'),
            sessionA
        );

        assert.equal(
            manager.getBattleByPlayer('3'),
            sessionB
        );

        executeCurrentPlayerAttack(manager, sessionB);

        assert.equal(battleB.turnNumber, 2);

        console.log(
            'TEST 148 SUPERATO - Isolamento restituzioni'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Battaglia in attesa dei depositi non rimovibile', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.canBeRemoved(), false);

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    manager.confirmDeposit(battle.id, '1');

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 149 SUPERATO - Attesa depositi non rimovibile'
    );

});

test('Battaglia in fase COIN_TOSS non rimovibile', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.confirmDeposit(battle.id, '2');

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.equal(battle.canBeRemoved(), false);

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 150 SUPERATO - COIN_TOSS non rimovibile'
    );

});

test('Battaglia in corso non rimovibile', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalRemainingTime =
            session.getRemainingTime();

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        executeCurrentPlayerAttack(manager, session);

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 151 SUPERATO - Battaglia in corso protetta'
        );

    } finally {

        session.stop();

    }

});

test('Battaglia sospesa non rimovibile', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        manager.disconnectPlayer(battle.id, '1');

        const originalRemainingTime =
            session.getRemainingTime();

        const originalReconnectionDeadline =
            session.reconnectionManager.getDeadline('1');

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalReconnectionDeadline
        );

        t.mock.timers.tick(10000);

        manager.reconnectPlayer(battle.id, '1');

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        console.log(
            'TEST 152 SUPERATO - Battaglia sospesa protetta'
        );

    } finally {

        session.stop();

    }

});

test('Battaglia FINISHED non ancora rimovibile', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        assert.equal(battle.state, BattleState.FINISHED);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(battle.settledAt, null);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        assert.equal(
            manager.isPlayerInBattle('1'),
            true
        );

        assert.equal(
            manager.isPlayerInBattle('2'),
            true
        );

        console.log(
            'TEST 153 SUPERATO - FINISHED non rimovibile'
        );

    } finally {

        session.stop();

    }

});

test('Battaglia SETTLED rimovibile', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        t.mock.timers.tick(5000);

        manager.confirmSettlement(battle.id);

        assert.equal(battle.state, BattleState.SETTLED);

        assert.equal(battle.canBeRemoved(), true);

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        assert.equal(battle.settledAt.getTime(), 5000);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 154 SUPERATO - SETTLED rimovibile'
        );

    } finally {

        session.stop();

    }

});

test('Battaglia annullata senza depositi rimovibile', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    manager.cancelBattle(battle.id);

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(
        manager.areRefundsCompleted(battle.id),
        true
    );

    assert.equal(
        manager.canRemoveBattle(battle.id),
        true
    );

    assert.equal(battle.refundedAt, null);

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 155 SUPERATO - Annullamento senza depositi rimovibile'
    );

});

test('Rimozione consentita dopo restituzione singolo NFT', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.cancelBattle(battle.id);

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        true
    );

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    assert.equal(
        battle.getPendingRefunds().length,
        1
    );

    manager.confirmRefund(battle.id, '1');

    assert.equal(
        manager.canRemoveBattle(battle.id),
        true
    );

    assert.equal(
        battle.getPendingRefunds().length,
        0
    );

    assert.equal(battle.state, BattleState.CANCELLED);

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 156 SUPERATO - Rimozione dopo singola restituzione'
    );

});

test('Rimozione consentita soltanto dopo entrambe le restituzioni', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battle.state, BattleState.CANCELLED);

        assert.equal(
            battle.getPendingRefunds().length,
            2
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        manager.confirmRefund(battle.id, '1');

        assert.equal(
            battle.getPendingRefunds().length,
            1
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        manager.confirmRefund(battle.id, '2');

        assert.equal(
            battle.getPendingRefunds().length,
            0
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        assert.equal(battle.state, BattleState.CANCELLED);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 157 SUPERATO - Rimozione dopo entrambe le restituzioni'
        );

    } finally {

        session.stop();

    }

});

test('Verifica rimozione di una battaglia inesistente', () => {

    const manager = new BattleManager();

    assert.throws(

        () => manager.canRemoveBattle(
            'battle-inesistente'
        ),

        /Battaglia non trovata/

    );

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    console.log(
        'TEST 158 SUPERATO - Battaglia inesistente gestita'
    );

});


test('Verifiche ripetute della rimovibilità senza effetti collaterali', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        manager.confirmSettlement(battle.id);

        const originalResult =
            manager.getBattleResult(battle.id);

        t.mock.timers.tick(10000);

        for (let i = 0; i < 10; i++) {

            assert.equal(
                manager.canRemoveBattle(battle.id),
                true
            );

        }

        assert.deepEqual(
            manager.getBattleResult(battle.id),
            originalResult
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        assert.equal(
            manager.getBattle(battle.id),
            session
        );

        assert.equal(
            manager.getBattleByPlayer('1'),
            session
        );

        assert.equal(
            manager.getBattleByPlayer('2'),
            session
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        console.log(
            'TEST 159 SUPERATO - Verifiche senza effetti collaterali'
        );

    } finally {

        session.stop();

    }

});

test('Isolamento delle condizioni di rimozione tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const sessionB = manager.createBattle(
        createPlayer('3'),
        createPlayer('4')
    );

    const sessionC = createStartedBattle(
        manager,
        '5',
        '6'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    const battleC = sessionC.battle;

    try {

        // Battaglia A: conclusa e settled

        manager.surrender(battleA.id, '1');

        manager.confirmSettlement(battleA.id);

        // Battaglia B: annullata con restituzione pendente

        manager.confirmDeposit(battleB.id, '3');

        manager.cancelBattle(battleB.id);

        // Battaglia C: ancora in corso

        t.mock.timers.tick(5000);

        const originalDeadlineC =
            sessionC.turnManager.deadline;

        assert.equal(
            manager.canRemoveBattle(battleA.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleB.id),
            false
        );

        assert.equal(
            manager.canRemoveBattle(battleC.id),
            false
        );

        // Completiamo la restituzione della battaglia B

        manager.confirmRefund(battleB.id, '3');

        assert.equal(
            manager.canRemoveBattle(battleA.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleB.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleC.id),
            false
        );

        assert.equal(battleA.state, BattleState.SETTLED);

        assert.equal(battleB.state, BattleState.CANCELLED);

        assert.equal(battleC.state, BattleState.IN_PROGRESS);

        assert.equal(
            sessionC.turnManager.isRunning(),
            true
        );

        assert.equal(
            sessionC.turnManager.deadline,
            originalDeadlineC
        );

        assert.equal(manager.getBattleCount(), 3);

        assert.equal(manager.getPlayerCount(), 6);

        executeCurrentPlayerAttack(manager, sessionC);

        assert.equal(battleC.turnNumber, 2);

        console.log(
            'TEST 160 SUPERATO - Isolamento condizioni di rimozione'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

        sessionC.stop();

    }

});
test('Ciclo di vita completo con vittoria per knockout', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    try {

        // Creazione della battaglia

        assert.equal(
            battle.state,
            BattleState.WAITING_FOR_DEPOSITS
        );

        assert.equal(
            manager.isBattleConcluded(battle.id),
            false
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        // Primo deposito

        manager.confirmDeposit(battle.id, '1');

        assert.equal(
            battle.state,
            BattleState.WAITING_FOR_DEPOSITS
        );

        // Secondo deposito

        manager.confirmDeposit(battle.id, '2');

        assert.equal(
            battle.state,
            BattleState.COIN_TOSS
        );

        // Avvio del combattimento

        manager.startBattle(battle.id);

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        const firstPlayerId = battle.firstPlayerId;

        // Esecuzione degli attacchi

        for (let i = 0; i < 9; i++) {

            executeCurrentPlayerAttack(
                manager,
                session
            );

        }

        // Verifica della conclusione

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        const result = manager.getBattleResult(
            battle.id
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(
            result.winner.userId,
            firstPlayerId
        );

        assert.equal(result.winner.card.hp, 20);

        assert.equal(result.loser.card.hp, 0);

        assert.equal(result.totalTurns, 9);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        // Conferma del settlement

        t.mock.timers.tick(5000);

        const settledResult =
            manager.confirmSettlement(battle.id);

        assert.deepEqual(settledResult, {

            ...result,

            state: BattleState.SETTLED,

            settledAt: new Date(5000)

        });

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        // La sessione è ancora registrata

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 161 SUPERATO - Ciclo completo knockout'
        );

    } finally {

        session.stop();

    }

});

test('Ciclo di vita completo con vittoria per resa', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        executeCurrentPlayerAttack(manager, session);

        const originalHp1 =
            battle.getPlayer('1').card.hp;

        const originalHp2 =
            battle.getPlayer('2').card.hp;

        t.mock.timers.tick(5000);

        const result = manager.surrender(
            battle.id,
            '1'
        );

        assert.equal(
            result.state,
            BattleState.FINISHED
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.SURRENDER
        );

        assert.equal(result.winner.userId, '2');

        assert.equal(result.loser.userId, '1');

        assert.equal(
            result.winner.card.hp,
            originalHp2
        );

        assert.equal(
            result.loser.card.hp,
            originalHp1
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        t.mock.timers.tick(10000);

        const settledResult =
            manager.confirmSettlement(battle.id);

        assert.equal(
            settledResult.state,
            BattleState.SETTLED
        );

        assert.equal(
            settledResult.finishedAt.getTime(),
            5000
        );

        assert.equal(
            settledResult.settledAt.getTime(),
            15000
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 162 SUPERATO - Ciclo completo resa'
        );

    } finally {

        session.stop();

    }

});

test('Ciclo di vita completo con vittoria per timeout', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const firstPlayer = battle.getCurrentPlayer();

        const opponent = battle.getOpponent(
            firstPlayer.userId
        );

        const requiredTimeouts =
            BattleConfig.MAX_CONSECUTIVE_TIMEOUTS * 2 - 1;

        for (let i = 0; i < requiredTimeouts; i++) {

            t.mock.timers.tick(
                BattleConfig.TURN_DURATION_MS
            );

        }

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        const result = manager.getBattleResult(
            battle.id
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.TIMEOUT
        );

        assert.equal(
            result.winner.userId,
            opponent.userId
        );

        assert.equal(
            result.loser.userId,
            firstPlayer.userId
        );

        assert.equal(
            firstPlayer.consecutiveTimeouts,
            BattleConfig.MAX_CONSECUTIVE_TIMEOUTS
        );

        assert.equal(result.winner.card.hp, 100);

        assert.equal(result.loser.card.hp, 100);

        assert.equal(
            result.totalTurns,
            requiredTimeouts
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        manager.confirmSettlement(battle.id);

        assert.equal(
            battle.state,
            BattleState.SETTLED
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 163 SUPERATO - Ciclo completo timeout'
        );

    } finally {

        session.stop();

    }

});

test('Ciclo di vita completo con vittoria per disconnessione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        manager.disconnectPlayer(battle.id, '1');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            manager.isBattleConcluded(battle.id),
            false
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        const result = manager.getBattleResult(
            battle.id
        );

        assert.equal(
            result.reason,
            BattleFinishReasons.DISCONNECTION
        );

        assert.equal(result.winner.userId, '2');

        assert.equal(result.loser.userId, '1');

        assert.equal(
            battle.getPlayer('1').reconnectionExpired,
            true
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        manager.confirmSettlement(battle.id);

        assert.equal(
            battle.state,
            BattleState.SETTLED
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        console.log(
            'TEST 164 SUPERATO - Ciclo completo disconnessione'
        );

    } finally {

        session.stop();

    }

});

test('Ciclo di vita completo con annullamento senza depositi', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    const result = manager.cancelBattle(battle.id);

    assert.equal(
        result.state,
        BattleState.CANCELLED
    );

    assert.equal(
        result.reason,
        BattleCancelReasons.DEPOSIT_CANCELLED
    );

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.equal(result.totalTurns, 0);

    assert.equal(result.pendingRefunds, 0);

    assert.equal(result.refundsCompleted, true);

    assert.equal(result.refundedAt, null);

    assert.equal(
        manager.isBattleConcluded(battle.id),
        true
    );

    assert.equal(
        manager.canRemoveBattle(battle.id),
        true
    );

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    assert.equal(
        session.reconnectionManager.timers.size,
        0
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 165 SUPERATO - Ciclo completo senza depositi'
    );

});

test('Ciclo di vita completo con annullamento e singola restituzione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    // Deposito del secondo giocatore

    manager.confirmDeposit(battle.id, '2');

    t.mock.timers.tick(5000);

    // Annullamento

    const cancellationResult =
        manager.cancelBattle(battle.id);

    assert.equal(
        cancellationResult.state,
        BattleState.CANCELLED
    );

    assert.equal(
        cancellationResult.pendingRefunds,
        1
    );

    assert.equal(
        cancellationResult.refundsCompleted,
        false
    );

    assert.equal(
        manager.canRemoveBattle(battle.id),
        false
    );

    assert.equal(
        battle.getPendingRefunds()[0].userId,
        '2'
    );

    // Restituzione

    t.mock.timers.tick(10000);

    const refundResult = manager.confirmRefund(
        battle.id,
        '2'
    );

    assert.equal(
        refundResult.state,
        BattleState.CANCELLED
    );

    assert.equal(refundResult.pendingRefunds, 0);

    assert.equal(refundResult.refundsCompleted, true);

    assert.equal(
        refundResult.finishedAt.getTime(),
        5000
    );

    assert.equal(
        refundResult.refundedAt.getTime(),
        15000
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        true
    );

    assert.equal(
        battle.getPlayer('2').refunded,
        true
    );

    assert.equal(
        battle.getPlayer('1').refunded,
        false
    );

    assert.equal(
        manager.canRemoveBattle(battle.id),
        true
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 166 SUPERATO - Ciclo completo singola restituzione'
    );

});

test('Ciclo di vita completo con doppia disconnessione e restituzioni', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        executeCurrentPlayerAttack(manager, session);

        const originalHp1 =
            battle.getPlayer('1').card.hp;

        const originalHp2 =
            battle.getPlayer('2').card.hp;

        // Disconnessione di entrambi

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        // Scadenza delle riconnessioni

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        const cancellationResult =
            manager.getBattleResult(battle.id);

        assert.equal(
            cancellationResult.reason,
            BattleCancelReasons.DOUBLE_DISCONNECTION
        );

        assert.equal(cancellationResult.winner, null);

        assert.equal(cancellationResult.loser, null);

        assert.equal(
            cancellationResult.pendingRefunds,
            2
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        // Prima restituzione

        t.mock.timers.tick(5000);

        manager.confirmRefund(battle.id, '1');

        assert.equal(
            battle.getPendingRefunds().length,
            1
        );

        assert.equal(
            manager.canRemoveBattle(battle.id),
            false
        );

        assert.equal(battle.refundedAt, null);

        // Seconda restituzione

        t.mock.timers.tick(10000);

        const result = manager.confirmRefund(
            battle.id,
            '2'
        );

        assert.equal(
            result.state,
            BattleState.CANCELLED
        );

        assert.equal(result.pendingRefunds, 0);

        assert.equal(result.refundsCompleted, true);

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        assert.equal(
            battle.getPlayer('1').card.hp,
            originalHp1
        );

        assert.equal(
            battle.getPlayer('2').card.hp,
            originalHp2
        );

        assert.equal(
            result.refundedAt.getTime(),
            BattleConfig.RECONNECTION_DURATION_MS + 15000
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        assert.equal(
            session.turnManager.isPaused(),
            false
        );

        assert.equal(
            session.reconnectionManager.timers.size,
            0
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 167 SUPERATO - Ciclo completo doppia restituzione'
        );

    } finally {

        session.stop();

    }

});

test('Integrazione di cicli di vita simultanei e indipendenti', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const sessionC = manager.createBattle(
        createPlayer('5'),
        createPlayer('6')
    );

    const sessionD = createStartedBattle(
        manager,
        '7',
        '8'
    );

    const battleA = sessionA.battle;
    const battleB = sessionB.battle;
    const battleC = sessionC.battle;
    const battleD = sessionD.battle;

    try {

        // Battaglia A: vittoria e settlement

        manager.surrender(battleA.id, '1');

        manager.confirmSettlement(battleA.id);

        // Battaglia B: vittoria senza settlement

        manager.surrender(battleB.id, '3');

        // Battaglia C: annullamento con deposito

        manager.confirmDeposit(battleC.id, '5');

        manager.cancelBattle(battleC.id);

        // Battaglia D: combattimento in corso

        t.mock.timers.tick(5000);

        const originalDeadlineD =
            sessionD.turnManager.deadline;

        // Verifica degli stati

        assert.equal(
            battleA.state,
            BattleState.SETTLED
        );

        assert.equal(
            battleB.state,
            BattleState.FINISHED
        );

        assert.equal(
            battleC.state,
            BattleState.CANCELLED
        );

        assert.equal(
            battleD.state,
            BattleState.IN_PROGRESS
        );

        // Verifica delle condizioni di rimozione

        assert.equal(
            manager.canRemoveBattle(battleA.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleB.id),
            false
        );

        assert.equal(
            manager.canRemoveBattle(battleC.id),
            false
        );

        assert.equal(
            manager.canRemoveBattle(battleD.id),
            false
        );

        // Conservazione del risultato della battaglia A

        const originalResultA =
            manager.getBattleResult(battleA.id);

        // Completiamo le operazioni pendenti

        manager.confirmSettlement(battleB.id);

        manager.confirmRefund(battleC.id, '5');

        assert.equal(
            manager.canRemoveBattle(battleA.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleB.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleC.id),
            true
        );

        assert.equal(
            manager.canRemoveBattle(battleD.id),
            false
        );

        // Verifica dell'isolamento

        assert.deepEqual(
            manager.getBattleResult(battleA.id),
            originalResultA
        );

        assert.equal(
            sessionD.turnManager.deadline,
            originalDeadlineD
        );

        assert.equal(
            sessionD.turnManager.isRunning(),
            true
        );

        executeCurrentPlayerAttack(manager, sessionD);

        assert.equal(battleD.turnNumber, 2);

        // Verifica dei registri

        assert.equal(manager.getBattleCount(), 4);

        assert.equal(manager.getPlayerCount(), 8);

        assert.equal(
            manager.getBattleByPlayer('1'),
            sessionA
        );

        assert.equal(
            manager.getBattleByPlayer('3'),
            sessionB
        );

        assert.equal(
            manager.getBattleByPlayer('5'),
            sessionC
        );

        assert.equal(
            manager.getBattleByPlayer('7'),
            sessionD
        );

        // Nessun giocatore viene ancora liberato

        assert.throws(

            () => manager.createBattle(
                createPlayer('1'),
                createPlayer('9')
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

        assert.equal(manager.getBattleCount(), 4);

        assert.equal(manager.getPlayerCount(), 8);

        console.log(
            'TEST 168 SUPERATO - Cicli di vita indipendenti'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

        sessionC.stop();

        sessionD.stop();

    }

});

test('Rimozione di una battaglia SETTLED', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        manager.confirmSettlement(battle.id);

        const originalResult =
            manager.getBattleResult(battle.id);

        assert.equal(
            manager.canRemoveBattle(battle.id),
            true
        );

        const result = manager.removeBattle(battle.id);

        assert.deepEqual(result, originalResult);

        assert.equal(result.state, BattleState.SETTLED);

        assert.equal(result.winner.userId, '2');

        assert.equal(manager.hasBattle(battle.id), false);

        assert.equal(manager.getBattle(battle.id), null);

        assert.equal(manager.getBattleCount(), 0);

        assert.equal(manager.getPlayerCount(), 0);

        assert.equal(manager.isPlayerInBattle('1'), false);

        assert.equal(manager.isPlayerInBattle('2'), false);

        assert.equal(manager.getBattleByPlayer('1'), null);

        assert.equal(manager.getBattleByPlayer('2'), null);

        console.log(
            'TEST 169 SUPERATO - Rimozione battaglia SETTLED'
        );

    } finally {

        session.stop();

    }

});

test('Rimozione di una battaglia annullata senza depositi', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    const cancellationResult =
        manager.cancelBattle(battle.id);

    assert.equal(
        manager.canRemoveBattle(battle.id),
        true
    );

    const result = manager.removeBattle(battle.id);

    assert.deepEqual(result, cancellationResult);

    assert.equal(result.state, BattleState.CANCELLED);

    assert.equal(result.pendingRefunds, 0);

    assert.equal(result.refundsCompleted, true);

    assert.equal(result.winner, null);

    assert.equal(result.loser, null);

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    assert.equal(manager.isPlayerInBattle('1'), false);

    assert.equal(manager.isPlayerInBattle('2'), false);

    console.log(
        'TEST 170 SUPERATO - Rimozione senza depositi'
    );

});

test('Rimozione dopo restituzione di un singolo NFT', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.cancelBattle(battle.id);

    const originalResult =
        manager.getBattleResult(battle.id);

    assert.throws(

        () => manager.removeBattle(battle.id),

        /La battaglia non può ancora essere rimossa/

    );

    assert.deepEqual(
        manager.getBattleResult(battle.id),
        originalResult
    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    manager.confirmRefund(battle.id, '1');

    const result = manager.removeBattle(battle.id);

    assert.equal(result.refundsCompleted, true);

    assert.equal(result.pendingRefunds, 0);

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    console.log(
        'TEST 171 SUPERATO - Rimozione dopo singola restituzione'
    );

});


test('Rimozione dopo entrambe le restituzioni', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.disconnectPlayer(battle.id, '1');

        manager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(battle.state, BattleState.CANCELLED);

        assert.throws(

            () => manager.removeBattle(battle.id),

            /La battaglia non può ancora essere rimossa/

        );

        manager.confirmRefund(battle.id, '1');

        assert.throws(

            () => manager.removeBattle(battle.id),

            /La battaglia non può ancora essere rimossa/

        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        manager.confirmRefund(battle.id, '2');

        const result = manager.removeBattle(battle.id);

        assert.equal(result.state, BattleState.CANCELLED);

        assert.equal(result.refundsCompleted, true);

        assert.equal(result.pendingRefunds, 0);

        assert.equal(manager.getBattleCount(), 0);

        assert.equal(manager.getPlayerCount(), 0);

        console.log(
            'TEST 172 SUPERATO - Rimozione dopo entrambe le restituzioni'
        );

    } finally {

        session.stop();

    }

});

test('Rimozione durante attesa dei depositi impedita', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    assert.throws(

        () => manager.removeBattle(battle.id),

        /La battaglia non può ancora essere rimossa/

    );

    manager.confirmDeposit(battle.id, '1');

    assert.throws(

        () => manager.removeBattle(battle.id),

        /La battaglia non può ancora essere rimossa/

    );

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.getPlayer('1').deposited, true);

    assert.equal(battle.getPlayer('2').deposited, false);

    assert.equal(manager.getBattle(battle.id), session);

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 173 SUPERATO - Attesa depositi protetta'
    );

});


test('Rimozione durante COIN_TOSS impedita', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.confirmDeposit(battle.id, '1');

    manager.confirmDeposit(battle.id, '2');

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.throws(

        () => manager.removeBattle(battle.id),

        /La battaglia non può ancora essere rimossa/

    );

    assert.equal(battle.state, BattleState.COIN_TOSS);

    assert.equal(battle.areBothDeposited(), true);

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(manager.getBattle(battle.id), session);

    console.log(
        'TEST 174 SUPERATO - COIN_TOSS protetto'
    );

});

test('Rimozione durante il combattimento impedita', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalRemainingTime =
            session.getRemainingTime();

        assert.throws(

            () => manager.removeBattle(battle.id),

            /La battaglia non può ancora essere rimossa/

        );

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(
            session.turnManager.deadline,
            originalDeadline
        );

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        executeCurrentPlayerAttack(manager, session);

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 175 SUPERATO - Combattimento protetto'
        );

    } finally {

        session.stop();

    }

});

test('Rimozione durante una sospensione impedita', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        manager.disconnectPlayer(battle.id, '1');

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        const originalRemainingTime =
            session.getRemainingTime();

        assert.throws(

            () => manager.removeBattle(battle.id),

            /La battaglia non può ancora essere rimossa/

        );

        assert.equal(battle.state, BattleState.PAUSED);

        assert.equal(session.turnManager.isPaused(), true);

        assert.equal(
            session.reconnectionManager.getDeadline('1'),
            originalDeadline
        );

        assert.equal(
            session.getRemainingTime(),
            originalRemainingTime
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        t.mock.timers.tick(10000);

        manager.reconnectPlayer(battle.id, '1');

        assert.equal(battle.state, BattleState.IN_PROGRESS);

        assert.equal(session.turnManager.isRunning(), true);

        console.log(
            'TEST 176 SUPERATO - Battaglia sospesa protetta'
        );

    } finally {

        session.stop();

    }

});

test('Rimozione prima del settlement impedita', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        const originalResult =
            manager.getBattleResult(battle.id);

        assert.equal(battle.state, BattleState.FINISHED);

        assert.throws(

            () => manager.removeBattle(battle.id),

            /La battaglia non può ancora essere rimossa/

        );

        assert.deepEqual(
            manager.getBattleResult(battle.id),
            originalResult
        );

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        assert.equal(manager.isPlayerInBattle('1'), true);

        assert.equal(manager.isPlayerInBattle('2'), true);

        manager.confirmSettlement(battle.id);

        manager.removeBattle(battle.id);

        assert.equal(manager.getBattleCount(), 0);

        assert.equal(manager.getPlayerCount(), 0);

        console.log(
            'TEST 177 SUPERATO - Settlement pendente protetto'
        );

    } finally {

        session.stop();

    }

});

test('Rimozione di una battaglia inesistente impedita', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.throws(

        () => manager.removeBattle('battle-inesistente'),

        /Battaglia non trovata/

    );

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    assert.equal(
        manager.getBattle(session.battle.id),
        session
    );

    console.log(
        'TEST 178 SUPERATO - Battaglia inesistente gestita'
    );

});

test('Doppia rimozione della stessa battaglia impedita', () => {

    const manager = new BattleManager();

    const session = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battle = session.battle;

    manager.cancelBattle(battle.id);

    manager.removeBattle(battle.id);

    assert.throws(

        () => manager.removeBattle(battle.id),

        /Battaglia non trovata/

    );

    assert.equal(manager.getBattleCount(), 0);

    assert.equal(manager.getPlayerCount(), 0);

    console.log(
        'TEST 179 SUPERATO - Doppia rimozione impedita'
    );

});

test('Nuova battaglia dopo la rimozione della precedente', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battleA = sessionA.battle;

    try {

        manager.surrender(battleA.id, '1');

        manager.confirmSettlement(battleA.id);

        assert.throws(

            () => manager.createBattle(
                createPlayer('1'),
                createPlayer('2')
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

        manager.removeBattle(battleA.id);

        assert.equal(manager.isPlayerInBattle('1'), false);

        assert.equal(manager.isPlayerInBattle('2'), false);

        const sessionB = manager.createBattle(
            createPlayer('1'),
            createPlayer('2')
        );

        const battleB = sessionB.battle;

        assert.notEqual(battleA.id, battleB.id);

        assert.equal(
            battleB.state,
            BattleState.WAITING_FOR_DEPOSITS
        );

        assert.equal(battleB.turnNumber, 0);

        assert.equal(battleB.winnerId, null);

        assert.equal(battleB.loserId, null);

        assert.equal(battleB.finishedAt, null);

        assert.equal(battleB.settledAt, null);

        assert.equal(battleB.refundedAt, null);

        assert.equal(battleB.getPlayer('1').card.hp, 100);

        assert.equal(battleB.getPlayer('2').card.hp, 100);

        assert.equal(battleB.getPlayer('1').deposited, false);

        assert.equal(battleB.getPlayer('2').deposited, false);

        assert.equal(manager.getBattleByPlayer('1'), sessionB);

        assert.equal(manager.getBattleByPlayer('2'), sessionB);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        console.log(
            'TEST 180 SUPERATO - Giocatori disponibili per nuova battaglia'
        );

    } finally {

        sessionA.stop();

    }

});

test('Richieste relative a battaglie rimosse impedite', () => {

    const manager = new BattleManager();

    const sessionA = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const oldBattleId = sessionA.battle.id;

    manager.cancelBattle(oldBattleId);

    manager.removeBattle(oldBattleId);

    const sessionB = manager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const battleB = sessionB.battle;

    assert.throws(

        () => manager.confirmDeposit(oldBattleId, '1'),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.surrender(oldBattleId, '1'),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.confirmSettlement(oldBattleId),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.confirmRefund(oldBattleId, '1'),

        /Battaglia non trovata/

    );

    assert.throws(

        () => manager.removeBattle(oldBattleId),

        /Battaglia non trovata/

    );

    assert.equal(
        battleB.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battleB.getPlayer('1').deposited, false);

    assert.equal(battleB.getPlayer('2').deposited, false);

    assert.equal(manager.getBattleByPlayer('1'), sessionB);

    assert.equal(manager.getBattleByPlayer('2'), sessionB);

    assert.equal(manager.getBattleCount(), 1);

    assert.equal(manager.getPlayerCount(), 2);

    console.log(
        'TEST 181 SUPERATO - Vecchie richieste isolate'
    );

});

test('Isolamento della rimozione tra battaglie', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const sessionA = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const sessionB = createStartedBattle(
        manager,
        '3',
        '4'
    );

    const battleA = sessionA.battle;

    const battleB = sessionB.battle;

    try {

        manager.surrender(battleA.id, '1');

        manager.confirmSettlement(battleA.id);

        t.mock.timers.tick(5000);

        const originalDeadlineB =
            sessionB.turnManager.deadline;

        const originalRemainingTimeB =
            sessionB.getRemainingTime();

        manager.removeBattle(battleA.id);

        assert.equal(manager.hasBattle(battleA.id), false);

        assert.equal(manager.hasBattle(battleB.id), true);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        assert.equal(manager.isPlayerInBattle('1'), false);

        assert.equal(manager.isPlayerInBattle('2'), false);

        assert.equal(manager.isPlayerInBattle('3'), true);

        assert.equal(manager.isPlayerInBattle('4'), true);

        assert.equal(manager.getBattleByPlayer('3'), sessionB);

        assert.equal(manager.getBattleByPlayer('4'), sessionB);

        assert.equal(battleB.state, BattleState.IN_PROGRESS);

        assert.equal(sessionB.turnManager.isRunning(), true);

        assert.equal(
            sessionB.turnManager.deadline,
            originalDeadlineB
        );

        assert.equal(
            sessionB.getRemainingTime(),
            originalRemainingTimeB
        );

        executeCurrentPlayerAttack(manager, sessionB);

        assert.equal(battleB.turnNumber, 2);

        console.log(
            'TEST 182 SUPERATO - Rimozione indipendente'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Arresto dei timer residui durante la rimozione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        manager.confirmSettlement(battle.id);

        let callbackExecuted = false;

        // Simulazione intenzionale di timer residui

        session.turnManager.start(() => {

            callbackExecuted = true;

        });

        session.reconnectionManager.start('1', () => {

            callbackExecuted = true;

        });

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        manager.removeBattle(battle.id);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(session.reconnectionManager.timers.size, 0);

        t.mock.timers.tick(
            BattleConfig.TURN_DURATION_MS +
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(callbackExecuted, false);

        assert.equal(manager.getBattleCount(), 0);

        assert.equal(manager.getPlayerCount(), 0);

        console.log(
            'TEST 183 SUPERATO - Timer residui arrestati'
        );

    } finally {

        session.stop();

    }

});

test('Arresto dei timer residui durante la rimozione', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        manager.confirmSettlement(battle.id);

        let callbackExecuted = false;

        // Simulazione intenzionale di timer residui

        session.turnManager.start(() => {

            callbackExecuted = true;

        });

        session.reconnectionManager.start('1', () => {

            callbackExecuted = true;

        });

        assert.equal(session.turnManager.isRunning(), true);

        assert.equal(
            session.reconnectionManager.hasActiveTimer('1'),
            true
        );

        manager.removeBattle(battle.id);

        assert.equal(session.turnManager.isRunning(), false);

        assert.equal(session.turnManager.isPaused(), false);

        assert.equal(session.reconnectionManager.timers.size, 0);

        t.mock.timers.tick(
            BattleConfig.TURN_DURATION_MS +
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(callbackExecuted, false);

        assert.equal(manager.getBattleCount(), 0);

        assert.equal(manager.getPlayerCount(), 0);

        console.log(
            'TEST 183 SUPERATO - Timer residui arrestati'
        );

    } finally {

        session.stop();

    }

});

test('Recupero del risultato dopo knockout', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        const firstPlayerId = battle.firstPlayerId;

        for (let i = 0; i < 9; i++) {

            executeCurrentPlayerAttack(
                manager,
                session
            );

        }

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        const result = manager.getBattleResult(
            battle.id
        );

        assert.equal(result.battleId, battle.id);

        assert.equal(
            result.reason,
            BattleFinishReasons.KNOCKOUT
        );

        assert.equal(
            result.winner.userId,
            firstPlayerId
        );

        assert.equal(result.winner.card.hp, 20);

        assert.equal(result.loser.card.hp, 0);

        assert.equal(result.totalTurns, 9);

        assert.equal(result.settledAt, null);

        assert.equal(
            manager.isBattleConcluded(battle.id),
            true
        );

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        console.log(
            'TEST 110 SUPERATO - Recupero risultato knockout'
        );

    } finally {

        session.stop();

    }

});

test('Annullamento di una battaglia FINISHED impedito', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const manager = new BattleManager();

    const session = createStartedBattle(
        manager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        manager.surrender(battle.id, '1');

        const originalResult =
            manager.getBattleResult(battle.id);

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.throws(

            () => manager.cancelBattle(battle.id),

            /La battaglia non può essere annullata/

        );

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        assert.deepEqual(
            manager.getBattleResult(battle.id),
            originalResult
        );

        assert.equal(battle.winnerId, '2');

        assert.equal(battle.loserId, '1');

        assert.equal(battle.cancelReason, null);

        assert.equal(manager.getBattleCount(), 1);

        assert.equal(manager.getPlayerCount(), 2);

        assert.equal(
            session.turnManager.isRunning(),
            false
        );

        console.log(
            'TEST 125 SUPERATO - Annullamento FINISHED impedito'
        );

    } finally {

        session.stop();

    }

});