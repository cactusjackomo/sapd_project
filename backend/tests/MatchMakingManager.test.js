import assert from 'node:assert/strict';

import { test } from 'node:test';

import BattleManager from '../battle/BattleManager.js';

import MatchmakingManager from '../matchmaking/MatchmakingManager.js';

import { BattleState } from '../battle/BattleState.js';

import { BattleConfig } from '../constants/BattleConstants.js';

import { EventEmitter } from 'node:events';

function createPlayer(userId) {

    return {

        userId: userId,

        username: `Player${userId}`,

        walletAddress: `wallet${userId}`,

        tokenId: String(userId),

        card: {

            _id: `card${userId}`,

            nome: `Carta${userId}`,

            tipo: 'Mensa',

            hp: 100,

            mossaPersonalizzata: {

                _id: `attack${userId}`,

                nome: 'Attacco',

                categoria: 'Personalizzata',

                tipologia: 'Danno',

                danno: 20

            },

            mossaComune: {}

        }

    };

}

function createStartedBattle(
    battleManager,
    userId1,
    userId2
) {

    const session = battleManager.createBattle(

        createPlayer(userId1),

        createPlayer(userId2)

    );

    const battleId = session.battle.id;

    battleManager.confirmDeposit(battleId, userId1);

    battleManager.confirmDeposit(battleId, userId2);

    battleManager.startBattle(battleId);

    return session;

}


test('Creazione del MatchmakingManager', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.ok(
        matchmakingManager instanceof MatchmakingManager
    );

    assert.ok(
        matchmakingManager.queue instanceof Map
    );

    assert.equal(
        matchmakingManager.queue.size,
        0
    );

    console.log(
        'TEST 1 SUPERATO - Creazione MatchmakingManager'
    );

});

test('Creazione senza BattleManager impedita', () => {

    assert.throws(

        () => new MatchmakingManager(),

        /BattleManager mancante/

    );

    assert.throws(

        () => new MatchmakingManager(null),

        /BattleManager mancante/

    );

    console.log(
        'TEST 2 SUPERATO - BattleManager mancante gestito'
    );

});

test('Condivisione della stessa istanza del BattleManager', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.strictEqual(

        matchmakingManager.battleManager,

        battleManager

    );

    console.log(
        'TEST 3 SUPERATO - Istanza BattleManager condivisa'
    );

});

test('Dimensione iniziale della coda uguale a zero', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 4 SUPERATO - Coda inizialmente vuota'
    );

});

test('Ricerca di un giocatore non presente nella coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer('1'),
        null
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 5 SUPERATO - Giocatore inesistente gestito'
    );

});

test('Gestione degli identificativi mancanti', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue(null),
        false
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue(undefined),
        false
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer(null),
        null
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer(undefined),
        null
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 6 SUPERATO - Identificativi mancanti gestiti'
    );

});

test('Recupero di un giocatore presente nella coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player = {

        userId: '1',

        username: 'Angelo'

    };

    matchmakingManager.queue.set(
        player.userId,
        player
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 7 SUPERATO - Recupero giocatore in coda'
    );

});

test('Normalizzazione degli identificativi dei giocatori', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player = {

        userId: '1',

        username: 'Angelo'

    };

    matchmakingManager.queue.set('1', player);

    assert.equal(
        matchmakingManager.isPlayerInQueue(1),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer(1),
        player
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 8 SUPERATO - Identificativi normalizzati'
    );

});

test('Dimensione della coda con più giocatori', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.queue.set('1', {

        userId: '1',

        username: 'Angelo'

    });

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    matchmakingManager.queue.set('2', {

        userId: '2',

        username: 'Toty'

    });

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    matchmakingManager.queue.set('3', {

        userId: '3',

        username: 'Player3'

    });

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('2'),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('3'),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('4'),
        false
    );

    console.log(
        'TEST 9 SUPERATO - Dimensione della coda corretta'
    );

});

test('Conservazione dell ordine di inserimento nella coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.queue.set('3', {

        userId: '3'

    });

    matchmakingManager.queue.set('1', {

        userId: '1'

    });

    matchmakingManager.queue.set('2', {

        userId: '2'

    });

    const playerIds = Array.from(
        matchmakingManager.queue.keys()
    );

    assert.deepEqual(

        playerIds,

        ['3', '1', '2']

    );

    console.log(
        'TEST 10 SUPERATO - Ordine di inserimento conservato'
    );

});

test('Indipendenza delle code di matchmaking', () => {

    const battleManager = new BattleManager();

    const matchmakingA = new MatchmakingManager(
        battleManager
    );

    const matchmakingB = new MatchmakingManager(
        battleManager
    );

    matchmakingA.queue.set('1', {

        userId: '1',

        username: 'Angelo'

    });

    assert.equal(
        matchmakingA.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingB.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingA.isPlayerInQueue('1'),
        true
    );

    assert.equal(
        matchmakingB.isPlayerInQueue('1'),
        false
    );

    assert.notStrictEqual(
        matchmakingA.queue,
        matchmakingB.queue
    );

    assert.strictEqual(
        matchmakingA.battleManager,
        matchmakingB.battleManager
    );

    console.log(
        'TEST 11 SUPERATO - Code indipendenti'
    );

});

test('Inserimento di un giocatore valido nella coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player = createPlayer('1');

    const result = matchmakingManager.joinQueue(player);

    assert.equal(result.userId, '1');

    assert.equal(result.username, 'Player1');

    assert.equal(result.walletAddress, 'wallet1');

    assert.equal(result.tokenId, '1');

    assert.deepEqual(result.card, player.card);

    assert.ok(result.joinedAt instanceof Date);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        result
    );

    console.log(
        'TEST 12 SUPERATO - Inserimento giocatore valido'
    );

});

test('Inserimento di più giocatori nella coda', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('2'),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('3'),
        true
    );

    console.log(
        'TEST 13 SUPERATO - Inserimento multiplo'
    );

});

test('Normalizzazione del userId durante inserimento', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const result = matchmakingManager.joinQueue(
        createPlayer(15)
    );

    assert.equal(result.userId, '15');

    assert.equal(typeof result.userId, 'string');

    assert.equal(
        matchmakingManager.isPlayerInQueue(15),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('15'),
        true
    );

    assert.equal(
        matchmakingManager.queue.has(15),
        false
    );

    assert.equal(
        matchmakingManager.queue.has('15'),
        true
    );

    console.log(
        'TEST 14 SUPERATO - UserId normalizzato'
    );

});

test('Normalizzazione del tokenId durante inserimento', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = createPlayer('1');

    player.tokenId = 25;

    const result = matchmakingManager.joinQueue(player);

    assert.equal(result.tokenId, '25');

    assert.equal(typeof result.tokenId, 'string');

    assert.equal(player.tokenId, 25);

    console.log(
        'TEST 15 SUPERATO - TokenId normalizzato'
    );

});

test('Registrazione del momento di ingresso nella coda', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    t.mock.timers.tick(5000);

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    t.mock.timers.tick(10000);

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    assert.equal(player1.joinedAt.getTime(), 0);

    assert.equal(player2.joinedAt.getTime(), 5000);

    assert.equal(player3.joinedAt.getTime(), 15000);

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 16 SUPERATO - Momenti di ingresso registrati'
    );

});

test('Inserimento di un giocatore non valido impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const invalidPlayers = [

        null,

        undefined,

        'player',

        15,

        true

    ];

    for (const player of invalidPlayers) {

        assert.throws(

            () => matchmakingManager.joinQueue(player),

            /Giocatore non valido/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 17 SUPERATO - Giocatore non valido gestito'
    );

});

test('Inserimento senza identificativo impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const invalidIds = [

        null,

        undefined,

        '',

        '   '

    ];

    for (const userId of invalidIds) {

        const player = createPlayer('1');

        player.userId = userId;

        assert.throws(

            () => matchmakingManager.joinQueue(player),

            /Identificativo del giocatore mancante/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 18 SUPERATO - Identificativo mancante gestito'
    );

});

test('Inserimento senza username impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const invalidUsernames = [

        null,

        undefined,

        '',

        '   ',

        15

    ];

    for (const username of invalidUsernames) {

        const player = createPlayer('1');

        player.username = username;

        assert.throws(

            () => matchmakingManager.joinQueue(player),

            /Username mancante/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 19 SUPERATO - Username mancante gestito'
    );

});

test('Inserimento senza indirizzo wallet impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const invalidWallets = [

        null,

        undefined,

        '',

        '   ',

        15

    ];

    for (const walletAddress of invalidWallets) {

        const player = createPlayer('1');

        player.walletAddress = walletAddress;

        assert.throws(

            () => matchmakingManager.joinQueue(player),

            /Indirizzo wallet mancante/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 20 SUPERATO - Wallet mancante gestito'
    );

});

test('Inserimento senza NFT selezionato impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const invalidTokenIds = [

        null,

        undefined,

        '',

        '   '

    ];

    for (const tokenId of invalidTokenIds) {

        const player = createPlayer('1');

        player.tokenId = tokenId;

        assert.throws(

            () => matchmakingManager.joinQueue(player),

            /NFT non selezionato/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 21 SUPERATO - NFT mancante gestito'
    );

});

test('Inserimento con tokenId uguale a zero consentito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = createPlayer('1');

    player.tokenId = 0;

    const result = matchmakingManager.joinQueue(player);

    assert.equal(result.tokenId, '0');

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 22 SUPERATO - TokenId zero accettato'
    );

});

test('Inserimento senza carta valida impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const invalidCards = [

        null,

        undefined,

        'card',

        15,

        []

    ];

    for (const card of invalidCards) {

        const player = createPlayer('1');

        player.card = card;

        assert.throws(

            () => matchmakingManager.joinQueue(player),

            /Carta non selezionata/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 23 SUPERATO - Carta non valida gestita'
    );

});

test('Indipendenza della carta registrata nella coda', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = createPlayer('1');

    const result = matchmakingManager.joinQueue(player);

    assert.notStrictEqual(result, player);

    assert.notStrictEqual(result.card, player.card);

    assert.notStrictEqual(

        result.card.mossaPersonalizzata,

        player.card.mossaPersonalizzata

    );

    player.username = 'UsernameModificato';

    player.card.hp = 50;

    player.card.mossaPersonalizzata.danno = 90;

    const queuedPlayer =
        matchmakingManager.getQueuedPlayer('1');

    assert.equal(queuedPlayer.username, 'Player1');

    assert.equal(queuedPlayer.card.hp, 100);

    assert.equal(
        queuedPlayer.card.mossaPersonalizzata.danno,
        20
    );

    console.log(
        'TEST 24 SUPERATO - Carta originale indipendente'
    );

});

test('Sovrascrittura di un giocatore in coda impedita', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const originalPlayer = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    t.mock.timers.tick(5000);

    const duplicatePlayer = createPlayer('1');

    duplicatePlayer.tokenId = '99';

    duplicatePlayer.card.hp = 200;

    assert.throws(

        () => matchmakingManager.joinQueue(duplicatePlayer),

        /Il giocatore è già presente nella coda/

    );

    const queuedPlayer =
        matchmakingManager.getQueuedPlayer('1');

    assert.strictEqual(queuedPlayer, originalPlayer);

    assert.equal(queuedPlayer.tokenId, '1');

    assert.equal(queuedPlayer.card.hp, 100);

    assert.equal(queuedPlayer.joinedAt.getTime(), 0);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 25 SUPERATO - Sovrascrittura impedita'
    );

});

test('Conservazione ordine FIFO attraverso joinQueue', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('5'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('8'));

    matchmakingManager.joinQueue(createPlayer('1'));

    const playerIds = Array.from(
        matchmakingManager.queue.keys()
    );

    assert.deepEqual(

        playerIds,

        ['5', '2', '8', '1']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        4
    );

    console.log(
        'TEST 26 SUPERATO - Ordine FIFO conservato'
    );

});

test('Inserimento senza creazione automatica della battaglia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        false
    );

    assert.equal(
        battleManager.isPlayerInBattle('2'),
        false
    );

    console.log(
        'TEST 27 SUPERATO - Inserimento senza avvio battaglia'
    );

});

test('Inserimento di un giocatore libero consentito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        false
    );

    const result = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(result.userId, '1');

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 28 SUPERATO - Giocatore libero accettato'
    );

});

test('Duplicazione con identificativi normalizzati impedita', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const originalPlayer = matchmakingManager.joinQueue(
        createPlayer(1)
    );

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('1')
        ),

        /Il giocatore è già presente nella coda/

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('1'),

        originalPlayer

    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer(1),

        originalPlayer

    );

    console.log(
        'TEST 29 SUPERATO - Duplicazione normalizzata impedita'
    );

});

test('Inserimento duplicato non altera ordine FIFO', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    t.mock.timers.tick(5000);

    matchmakingManager.joinQueue(createPlayer('2'));

    t.mock.timers.tick(5000);

    matchmakingManager.joinQueue(createPlayer('3'));

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('1')
        ),

        /Il giocatore è già presente nella coda/

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['1', '2', '3']

    );

    assert.equal(player1.joinedAt.getTime(), 0);

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 30 SUPERATO - Ordine FIFO protetto'
    );

});

test('Ingresso durante attesa dei depositi impedito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    assert.equal(

        battle.state,

        BattleState.WAITING_FOR_DEPOSITS

    );

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('1')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    battleManager.confirmDeposit(battle.id, '1');

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('2')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    assert.equal(
        battle.getPlayer('1').deposited,
        true
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    console.log(
        'TEST 31 SUPERATO - Attesa depositi protetta'
    );

});


test('Ingresso durante COIN_TOSS impedito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    battleManager.confirmDeposit(battle.id, '1');

    battleManager.confirmDeposit(battle.id, '2');

    assert.equal(
        battle.state,
        BattleState.COIN_TOSS
    );

    for (const userId of ['1', '2']) {

        assert.throws(

            () => matchmakingManager.joinQueue(
                createPlayer(userId)
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battle.state,
        BattleState.COIN_TOSS
    );

    assert.equal(
        battle.areBothDeposited(),
        true
    );

    console.log(
        'TEST 32 SUPERATO - COIN_TOSS protetto'
    );

});

test('Ingresso durante il combattimento impedito', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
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

        for (const userId of ['1', '2']) {

            assert.throws(

                () => matchmakingManager.joinQueue(
                    createPlayer(userId)
                ),

                /Il giocatore è già impegnato in una battaglia/

            );

        }

        assert.equal(
            matchmakingManager.getQueueSize(),
            0
        );

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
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

        const currentPlayer = battle.getCurrentPlayer();

        battleManager.executeMove(

            battle.id,

            currentPlayer.userId,

            `attack${currentPlayer.userId}`,

            battle.turnNumber

        );

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 33 SUPERATO - Combattimento protetto'
        );

    } finally {

        session.stop();

    }

});

test('Ingresso durante una battaglia sospesa impedito', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        battleManager.disconnectPlayer(battle.id, '1');

        assert.equal(
            battle.state,
            BattleState.PAUSED
        );

        const originalDeadline =
            session.reconnectionManager.getDeadline('1');

        for (const userId of ['1', '2']) {

            assert.throws(

                () => matchmakingManager.joinQueue(
                    createPlayer(userId)
                ),

                /Il giocatore è già impegnato in una battaglia/

            );

        }

        assert.equal(
            matchmakingManager.getQueueSize(),
            0
        );

        assert.equal(

            session.reconnectionManager.getDeadline('1'),

            originalDeadline

        );

        assert.equal(
            session.turnManager.isPaused(),
            true
        );

        t.mock.timers.tick(10000);

        battleManager.reconnectPlayer(battle.id, '1');

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
        );

        assert.equal(
            session.turnManager.isRunning(),
            true
        );

        console.log(
            'TEST 34 SUPERATO - Battaglia sospesa protetta'
        );

    } finally {

        session.stop();

    }

});

test('Ingresso prima del settlement impedito', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        battleManager.surrender(battle.id, '1');

        const originalResult =
            battleManager.getBattleResult(battle.id);

        assert.equal(
            battle.state,
            BattleState.FINISHED
        );

        for (const userId of ['1', '2']) {

            assert.throws(

                () => matchmakingManager.joinQueue(
                    createPlayer(userId)
                ),

                /Il giocatore è già impegnato in una battaglia/

            );

        }

        assert.equal(
            matchmakingManager.getQueueSize(),
            0
        );

        assert.deepEqual(

            battleManager.getBattleResult(battle.id),

            originalResult

        );

        assert.equal(
            battleManager.canRemoveBattle(battle.id),
            false
        );

        console.log(
            'TEST 35 SUPERATO - Settlement pendente protetto'
        );

    } finally {

        session.stop();

    }

});

test('Ingresso con battaglia SETTLED ancora registrata impedito', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        battleManager.surrender(battle.id, '1');

        battleManager.confirmSettlement(battle.id);

        assert.equal(
            battle.state,
            BattleState.SETTLED
        );

        assert.equal(
            battleManager.canRemoveBattle(battle.id),
            true
        );

        for (const userId of ['1', '2']) {

            assert.throws(

                () => matchmakingManager.joinQueue(
                    createPlayer(userId)
                ),

                /Il giocatore è già impegnato in una battaglia/

            );

        }

        assert.equal(
            matchmakingManager.getQueueSize(),
            0
        );

        assert.equal(
            battleManager.getBattleCount(),
            1
        );

        assert.equal(
            battleManager.getPlayerCount(),
            2
        );

        console.log(
            'TEST 36 SUPERATO - Battaglia SETTLED ancora registrata'
        );

    } finally {

        session.stop();

    }

});

test('Ingresso con restituzione NFT pendente impedito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    battleManager.confirmDeposit(battle.id, '1');

    battleManager.cancelBattle(battle.id);

    assert.equal(
        battle.state,
        BattleState.CANCELLED
    );

    assert.equal(
        battleManager.areRefundsCompleted(battle.id),
        false
    );

    for (const userId of ['1', '2']) {

        assert.throws(

            () => matchmakingManager.joinQueue(
                createPlayer(userId)
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleResult(battle.id).pendingRefunds,
        1
    );

    console.log(
        'TEST 37 SUPERATO - Restituzione pendente protetta'
    );

});

test('Ingresso con battaglia annullata ancora registrata impedito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    battleManager.cancelBattle(battle.id);

    assert.equal(
        battleManager.canRemoveBattle(battle.id),
        true
    );

    for (const userId of ['1', '2']) {

        assert.throws(

            () => matchmakingManager.joinQueue(
                createPlayer(userId)
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    console.log(
        'TEST 38 SUPERATO - Battaglia annullata ancora registrata'
    );

});

test('Ingresso dopo restituzione ma prima della rimozione impedito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    battleManager.confirmDeposit(battle.id, '1');

    battleManager.cancelBattle(battle.id);

    battleManager.confirmRefund(battle.id, '1');

    assert.equal(
        battleManager.areRefundsCompleted(battle.id),
        true
    );

    assert.equal(
        battleManager.canRemoveBattle(battle.id),
        true
    );

    for (const userId of ['1', '2']) {

        assert.throws(

            () => matchmakingManager.joinQueue(
                createPlayer(userId)
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 39 SUPERATO - Restituzione completata ma sessione registrata'
    );

});

test('Ingresso durante restituzioni parziali impedito', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        battleManager.disconnectPlayer(battle.id, '1');

        battleManager.disconnectPlayer(battle.id, '2');

        t.mock.timers.tick(
            BattleConfig.RECONNECTION_DURATION_MS
        );

        assert.equal(
            battle.state,
            BattleState.CANCELLED
        );

        battleManager.confirmRefund(battle.id, '1');

        assert.equal(
            battleManager.getBattleResult(battle.id).pendingRefunds,
            1
        );

        for (const userId of ['1', '2']) {

            assert.throws(

                () => matchmakingManager.joinQueue(
                    createPlayer(userId)
                ),

                /Il giocatore è già impegnato in una battaglia/

            );

        }

        assert.equal(
            matchmakingManager.getQueueSize(),
            0
        );

        assert.equal(
            battleManager.canRemoveBattle(battle.id),
            false
        );

        console.log(
            'TEST 40 SUPERATO - Restituzioni parziali protette'
        );

    } finally {

        session.stop();

    }

});

test('Nuova ricerca dopo rimozione battaglia SETTLED', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        battleManager.surrender(battle.id, '1');

        battleManager.confirmSettlement(battle.id);

        assert.throws(

            () => matchmakingManager.joinQueue(
                createPlayer('1')
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

        battleManager.removeBattle(battle.id);

        assert.equal(
            battleManager.isPlayerInBattle('1'),
            false
        );

        assert.equal(
            battleManager.isPlayerInBattle('2'),
            false
        );

        const player1 = createPlayer('1');

        // Simuliamo la selezione di un altro NFT
        // dopo la sconfitta nella precedente battaglia.

        player1.tokenId = '101';

        matchmakingManager.joinQueue(player1);

        matchmakingManager.joinQueue(createPlayer('2'));

        assert.equal(
            matchmakingManager.getQueueSize(),
            2
        );

        assert.equal(
            matchmakingManager.isPlayerInQueue('1'),
            true
        );

        assert.equal(
            matchmakingManager.isPlayerInQueue('2'),
            true
        );

        assert.equal(
            matchmakingManager.getQueuedPlayer('1').tokenId,
            '101'
        );

        assert.equal(
            battleManager.getBattleCount(),
            0
        );

        assert.equal(
            battleManager.getPlayerCount(),
            0
        );

        console.log(
            'TEST 41 SUPERATO - Nuova ricerca dopo settlement'
        );

    } finally {

        session.stop();

    }

});

test('Nuova ricerca dopo rimozione battaglia CANCELLED', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    battleManager.confirmDeposit(battle.id, '1');

    battleManager.cancelBattle(battle.id);

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('1')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    battleManager.confirmRefund(battle.id, '1');

    battleManager.removeBattle(battle.id);

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['1', '2']

    );

    console.log(
        'TEST 42 SUPERATO - Nuova ricerca dopo annullamento'
    );

});

test('Normalizzazione degli identificativi tra i manager', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer(2)

    );

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer(1)
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('2')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    console.log(
        'TEST 43 SUPERATO - Identificativi coerenti tra manager'
    );

});

test('Isolamento tra matchmaking e battaglie registrate', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const sessionA = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const sessionB = battleManager.createBattle(

        createPlayer('3'),

        createPlayer('4')

    );

    try {

        const originalDeadline =
            sessionA.turnManager.deadline;

        matchmakingManager.joinQueue(createPlayer('5'));

        matchmakingManager.joinQueue(createPlayer('6'));

        for (const userId of ['1', '2', '3', '4']) {

            assert.throws(

                () => matchmakingManager.joinQueue(
                    createPlayer(userId)
                ),

                /Il giocatore è già impegnato in una battaglia/

            );

        }

        assert.deepEqual(

            Array.from(matchmakingManager.queue.keys()),

            ['5', '6']

        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            2
        );

        assert.equal(
            battleManager.getBattleCount(),
            2
        );

        assert.equal(
            battleManager.getPlayerCount(),
            4
        );

        assert.equal(

            sessionA.battle.state,

            BattleState.IN_PROGRESS

        );

        assert.equal(

            sessionB.battle.state,

            BattleState.WAITING_FOR_DEPOSITS

        );

        assert.equal(

            sessionA.turnManager.deadline,

            originalDeadline

        );

        assert.equal(
            sessionA.turnManager.isRunning(),
            true
        );

        for (const userId of ['5', '6']) {

            assert.equal(
                battleManager.isPlayerInBattle(userId),
                false
            );

        }

        console.log(
            'TEST 44 SUPERATO - Isolamento matchmaking e battaglie'
        );

    } finally {

        sessionA.stop();

        sessionB.stop();

    }

});

test('Rimozione di un giocatore presente nella coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    const result = matchmakingManager.leaveQueue('1');

    assert.equal(result, true);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer('1'),
        null
    );

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        false
    );

    console.log(
        'TEST 45 SUPERATO - Rimozione giocatore dalla coda'
    );

});

test('Rimozione di un giocatore inesistente', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const originalPlayer = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const result = matchmakingManager.leaveQueue('99');

    assert.equal(result, false);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        originalPlayer
    );

    console.log(
        'TEST 46 SUPERATO - Giocatore inesistente gestito'
    );

});
test('Annullamento con identificativi mancanti', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    assert.equal(
        matchmakingManager.leaveQueue(null),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue(undefined),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue(),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue(''),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue('   '),
        false
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    console.log(
        'TEST 47 SUPERATO - Identificativi mancanti gestiti'
    );

});

test('Normalizzazione identificativi durante la rimozione', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('15'));

    assert.equal(
        matchmakingManager.leaveQueue(15),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('15'),
        false
    );

    matchmakingManager.joinQueue(createPlayer(20));

    assert.equal(
        matchmakingManager.leaveQueue('20'),
        true
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue(20),
        false
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 48 SUPERATO - Identificativi normalizzati'
    );

});

test('Annullamento duplicato della ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    assert.equal(
        matchmakingManager.leaveQueue('1'),
        true
    );

    assert.equal(
        matchmakingManager.leaveQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 49 SUPERATO - Annullamento duplicato gestito'
    );

});

test('Rimozione selettiva di un giocatore', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    matchmakingManager.joinQueue(createPlayer('2'));

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    assert.equal(
        matchmakingManager.leaveQueue('2'),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player1
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer('2'),
        null
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    console.log(
        'TEST 50 SUPERATO - Rimozione selettiva'
    );

});

test('Conservazione ordine FIFO dopo una rimozione', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('5'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('8'));

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.leaveQueue('2');

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['5', '8', '1']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 51 SUPERATO - Ordine FIFO conservato'
    );

});

test('Rimozione di tutti i giocatori dalla coda', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    assert.equal(
        matchmakingManager.leaveQueue('2'),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.equal(
        matchmakingManager.leaveQueue('1'),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.leaveQueue('3'),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        []

    );

    console.log(
        'TEST 52 SUPERATO - Svuotamento della coda'
    );

});

test('Nuova ricerca dopo annullamento consentita', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const firstSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    matchmakingManager.leaveQueue('1');

    const secondSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.notStrictEqual(
        firstSearch,
        secondSearch
    );

    assert.equal(secondSearch.userId, '1');

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        secondSearch
    );

    console.log(
        'TEST 53 SUPERATO - Nuova ricerca consentita'
    );

});

test('Aggiornamento del momento di ingresso dopo annullamento', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const firstSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    t.mock.timers.tick(5000);

    matchmakingManager.leaveQueue('1');

    t.mock.timers.tick(10000);

    const secondSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        firstSearch.joinedAt.getTime(),
        0
    );

    assert.equal(
        secondSearch.joinedAt.getTime(),
        15000
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 54 SUPERATO - Nuovo momento di ingresso'
    );

});

test('Selezione di un NFT differente dopo annullamento', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const firstPlayer = createPlayer('1');

    const firstSearch = matchmakingManager.joinQueue(
        firstPlayer
    );

    matchmakingManager.leaveQueue('1');

    const secondPlayer = createPlayer('1');

    secondPlayer.tokenId = '99';

    secondPlayer.card._id = 'card99';

    secondPlayer.card.nome = 'NuovaCarta';

    secondPlayer.card.hp = 150;

    secondPlayer.card.mossaPersonalizzata.danno = 30;

    const secondSearch = matchmakingManager.joinQueue(
        secondPlayer
    );

    assert.equal(firstSearch.tokenId, '1');

    assert.equal(firstSearch.card.hp, 100);

    assert.equal(secondSearch.tokenId, '99');

    assert.equal(secondSearch.card.id, undefined);

    assert.equal(secondSearch.card._id, 'card99');

    assert.equal(secondSearch.card.nome, 'NuovaCarta');

    assert.equal(secondSearch.card.hp, 150);

    assert.equal(
        secondSearch.card.mossaPersonalizzata.danno,
        30
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        secondSearch
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 55 SUPERATO - Nuova carta selezionata'
    );

});

test('Nuovo ingresso dopo annullamento in fondo alla coda', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    matchmakingManager.leaveQueue('1');

    matchmakingManager.joinQueue(createPlayer('1'));

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2', '3', '1']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 56 SUPERATO - Nuovo ingresso in fondo alla coda'
    );

});

test('Isolamento della rimozione tra istanze di matchmaking', () => {

    const battleManager = new BattleManager();

    const matchmakingA = new MatchmakingManager(
        battleManager
    );

    const matchmakingB = new MatchmakingManager(
        battleManager
    );

    matchmakingA.joinQueue(createPlayer('1'));

    matchmakingB.joinQueue(createPlayer('2'));

    assert.equal(
        matchmakingA.leaveQueue('2'),
        false
    );

    assert.equal(
        matchmakingA.leaveQueue('1'),
        true
    );

    assert.equal(
        matchmakingA.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingB.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingB.isPlayerInQueue('2'),
        true
    );

    console.log(
        'TEST 57 SUPERATO - Isolamento delle code'
    );

});

test('Annullamento ricerca con battaglia già registrata', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const battle = session.battle;

    assert.equal(
        matchmakingManager.leaveQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue('2'),
        false
    );

    assert.equal(

        battle.state,

        BattleState.WAITING_FOR_DEPOSITS

    );

    assert.equal(
        battle.cancelReason,
        null
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('1'),
        session
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('2'),
        session
    );

    console.log(
        'TEST 58 SUPERATO - Battaglia registrata protetta'
    );

});

test('Annullamento ricerca senza interferire con combattimento', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        matchmakingManager.joinQueue(createPlayer('3'));

        matchmakingManager.joinQueue(createPlayer('4'));

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalRemainingTime =
            session.getRemainingTime();

        assert.equal(
            matchmakingManager.leaveQueue('3'),
            true
        );

        assert.equal(
            matchmakingManager.leaveQueue('1'),
            false
        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            1
        );

        assert.equal(
            matchmakingManager.isPlayerInQueue('4'),
            true
        );

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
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

        const currentPlayer = battle.getCurrentPlayer();

        battleManager.executeMove(

            battle.id,

            currentPlayer.userId,

            `attack${currentPlayer.userId}`,

            battle.turnNumber

        );

        assert.equal(battle.turnNumber, 2);

        console.log(
            'TEST 59 SUPERATO - Combattimento non influenzato'
        );

    } finally {

        session.stop();

    }

});

test('Ciclo completo di ricerca e annullamento', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    t.mock.timers.tick(5000);

    matchmakingManager.joinQueue(createPlayer('2'));

    t.mock.timers.tick(5000);

    matchmakingManager.joinQueue(createPlayer('3'));

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.equal(
        matchmakingManager.leaveQueue('2'),
        true
    );

    assert.equal(
        matchmakingManager.leaveQueue('2'),
        false
    );

    t.mock.timers.tick(5000);

    const newPlayer2 = createPlayer('2');

    newPlayer2.tokenId = '102';

    const newSearch = matchmakingManager.joinQueue(
        newPlayer2
    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['1', '3', '2']

    );

    assert.equal(newSearch.tokenId, '102');

    assert.equal(
        newSearch.joinedAt.getTime(),
        15000
    );

    matchmakingManager.leaveQueue('1');

    matchmakingManager.leaveQueue('3');

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2']

    );

    matchmakingManager.leaveQueue('2');

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 60 SUPERATO - Ciclo completo ricerca e annullamento'
    );

});

test('Ricerca coppia con coda vuota', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const match = matchmakingManager.findMatch();

    assert.equal(match, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 61 SUPERATO - Coda vuota gestita'
    );

});

test('Ricerca coppia con un solo giocatore', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const match = matchmakingManager.findMatch();

    assert.equal(match, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    console.log(
        'TEST 62 SUPERATO - Giocatore singolo rimane in attesa'
    );

});

test('Individuazione di due giocatori disponibili', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const match = matchmakingManager.findMatch();

    assert.notEqual(match, null);

    assert.strictEqual(match.player1, player1);

    assert.strictEqual(match.player2, player2);

    assert.equal(match.player1.userId, '1');

    assert.equal(match.player2.userId, '2');

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    console.log(
        'TEST 63 SUPERATO - Prima coppia individuata'
    );

});

test('Individuazione coppia con tre giocatori disponibili', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '1');

    assert.equal(match.player2.userId, '2');

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 64 SUPERATO - Prima coppia selezionata su tre giocatori'
    );

});

test('Selezione della coppia secondo ordine FIFO', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('5'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('8'));

    matchmakingManager.joinQueue(createPlayer('1'));

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '5');

    assert.equal(match.player2.userId, '2');

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['5', '2', '8', '1']

    );

    console.log(
        'TEST 65 SUPERATO - Selezione FIFO corretta'
    );

});

test('Selezione FIFO con momenti di ingresso identici', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('8')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(player1.joinedAt.getTime(), 0);

    assert.equal(player2.joinedAt.getTime(), 0);

    assert.equal(player3.joinedAt.getTime(), 0);

    const match = matchmakingManager.findMatch();

    assert.strictEqual(match.player1, player1);

    assert.strictEqual(match.player2, player2);

    console.log(
        'TEST 66 SUPERATO - Ordine rispettato con timestamp identici'
    );

});

test('Selezione della coppia dopo annullamento ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    matchmakingManager.leaveQueue('1');

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '2');

    assert.equal(match.player2.userId, '3');

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    console.log(
        'TEST 67 SUPERATO - Giocatore uscito escluso dalla selezione'
    );

});

test('Selezione FIFO dopo nuovo ingresso di un giocatore', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    matchmakingManager.leaveQueue('1');

    matchmakingManager.joinQueue(createPlayer('1'));

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '2');

    assert.equal(match.player2.userId, '3');

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2', '3', '1']

    );

    console.log(
        'TEST 68 SUPERATO - Nuovo ingresso rispetta priorità FIFO'
    );

});

test('Individuazione coppia senza rimozione dalla coda', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const match = matchmakingManager.findMatch();

    assert.notEqual(match, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        player2
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    console.log(
        'TEST 69 SUPERATO - Coda non modificata'
    );

});

test('Individuazione coppia senza creazione battaglia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const match = matchmakingManager.findMatch();

    assert.notEqual(match, null);

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        false
    );

    assert.equal(
        battleManager.isPlayerInBattle('2'),
        false
    );

    console.log(
        'TEST 70 SUPERATO - Nessuna battaglia creata'
    );

});

test('Selezione ripetuta della stessa coppia', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    const firstMatch = matchmakingManager.findMatch();

    const secondMatch = matchmakingManager.findMatch();

    const thirdMatch = matchmakingManager.findMatch();

    assert.deepEqual(firstMatch, secondMatch);

    assert.deepEqual(secondMatch, thirdMatch);

    assert.strictEqual(
        firstMatch.player1,
        thirdMatch.player1
    );

    assert.strictEqual(
        firstMatch.player2,
        thirdMatch.player2
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 71 SUPERATO - Selezione ripetuta coerente'
    );

});

test('Esclusione del primo giocatore non disponibile', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    // Simuliamo un cambiamento di disponibilità
    // successivo all'ingresso nella coda.

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('4')

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '2');

    assert.equal(match.player2.userId, '3');

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 72 SUPERATO - Primo giocatore non disponibile ignorato'
    );

});

test('Esclusione del secondo giocatore non disponibile', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    battleManager.createBattle(

        createPlayer('2'),

        createPlayer('4')

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '1');

    assert.equal(match.player2.userId, '3');

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 73 SUPERATO - Secondo giocatore non disponibile ignorato'
    );

});

test('Esclusione di più giocatori non disponibili', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['1', '2', '3', '4', '5']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('3')

    );

    battleManager.createBattle(

        createPlayer('4'),

        createPlayer('6')

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '2');

    assert.equal(match.player2.userId, '5');

    assert.equal(
        matchmakingManager.getQueueSize(),
        5
    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    assert.equal(
        battleManager.getPlayerCount(),
        4
    );

    console.log(
        'TEST 74 SUPERATO - Più giocatori non disponibili ignorati'
    );

});

test('Ricerca con un solo giocatore effettivamente disponibile', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.equal(
        battleManager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 75 SUPERATO - Un solo disponibile non sufficiente'
    );

});

test('Ricerca senza giocatori effettivamente disponibili', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    matchmakingManager.joinQueue(createPlayer('4'));

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    battleManager.createBattle(

        createPlayer('3'),

        createPlayer('4')

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        4
    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    console.log(
        'TEST 76 SUPERATO - Nessun giocatore disponibile gestito'
    );

});

test('Esclusione giocatore con battaglia SETTLED registrata', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    const session = createStartedBattle(
        battleManager,
        '1',
        '4'
    );

    const battle = session.battle;

    try {

        battleManager.surrender(battle.id, '4');

        battleManager.confirmSettlement(battle.id);

        assert.equal(
            battle.state,
            BattleState.SETTLED
        );

        assert.equal(
            battleManager.canRemoveBattle(battle.id),
            true
        );

        const match = matchmakingManager.findMatch();

        assert.equal(match.player1.userId, '2');

        assert.equal(match.player2.userId, '3');

        assert.equal(
            battleManager.isPlayerInBattle('1'),
            true
        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            3
        );

        console.log(
            'TEST 77 SUPERATO - Battaglia SETTLED ancora registrata esclusa'
        );

    } finally {

        session.stop();

    }

});

test('Selezione coppia senza interferire con combattimento', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(
        battleManager,
        '1',
        '2'
    );

    const battle = session.battle;

    try {

        matchmakingManager.joinQueue(createPlayer('3'));

        matchmakingManager.joinQueue(createPlayer('4'));

        matchmakingManager.joinQueue(createPlayer('5'));

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalRemainingTime =
            session.getRemainingTime();

        const originalTurnNumber =
            battle.turnNumber;

        const match = matchmakingManager.findMatch();

        assert.equal(match.player1.userId, '3');

        assert.equal(match.player2.userId, '4');

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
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

        assert.equal(
            battle.turnNumber,
            originalTurnNumber
        );

        assert.equal(
            battleManager.getBattleCount(),
            1
        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            3
        );

        const currentPlayer = battle.getCurrentPlayer();

        battleManager.executeMove(

            battle.id,

            currentPlayer.userId,

            `attack${currentPlayer.userId}`,

            battle.turnNumber

        );

        assert.equal(
            battle.turnNumber,
            originalTurnNumber + 1
        );

        console.log(
            'TEST 78 SUPERATO - Isolamento matchmaking e combattimento'
        );

    } finally {

        session.stop();

    }

});

test('Tentativo di abbinamento con coda vuota', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = matchmakingManager.tryMatch();

    assert.equal(session, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 79 SUPERATO - Abbinamento con coda vuota'
    );

});

test('Tentativo di abbinamento con un solo giocatore', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const session = matchmakingManager.tryMatch();

    assert.equal(session, null);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 80 SUPERATO - Giocatore rimane in attesa'
    );

});

test('Creazione battaglia attraverso il matchmaking', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.ok(session.battle);

    assert.ok(session.battle.id);

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    assert.strictEqual(
        battleManager.getBattle(session.battle.id),
        session
    );

    assert.deepEqual(

        session.battle.players.map(
            player => player.userId
        ),

        ['1', '2']

    );

    console.log(
        'TEST 81 SUPERATO - Battaglia creata dal matchmaking'
    );

});

test('Registrazione partecipanti dopo abbinamento', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    for (const userId of ['1', '2']) {

        assert.equal(
            battleManager.isPlayerInBattle(userId),
            true
        );

        assert.strictEqual(
            battleManager.getBattleByPlayer(userId),
            session
        );

        assert.equal(
            matchmakingManager.isPlayerInQueue(userId),
            false
        );

    }

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    console.log(
        'TEST 82 SUPERATO - Partecipanti registrati correttamente'
    );

});

test('Stato iniziale battaglia creata dal matchmaking', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    const battle = session.battle;

    assert.equal(
        battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battle.turnNumber, 0);

    assert.equal(battle.currentPlayerId, null);

    assert.equal(battle.firstPlayerId, null);

    assert.equal(battle.winnerId, null);

    assert.equal(battle.loserId, null);

    assert.equal(
        battle.getPlayer('1').deposited,
        false
    );

    assert.equal(
        battle.getPlayer('2').deposited,
        false
    );

    assert.equal(
        session.turnManager.isRunning(),
        false
    );

    assert.equal(
        session.reconnectionManager.hasActiveTimer('1'),
        false
    );

    assert.equal(
        session.reconnectionManager.hasActiveTimer('2'),
        false
    );

    console.log(
        'TEST 83 SUPERATO - Stato iniziale corretto'
    );

});

test('Conservazione carte selezionate durante abbinamento', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = createPlayer('1');

    const player2 = createPlayer('2');

    player1.tokenId = '101';

    player1.card.hp = 150;

    player1.card.mossaPersonalizzata.danno = 30;

    player2.tokenId = '202';

    player2.card.hp = 120;

    player2.card.mossaPersonalizzata.danno = 25;

    matchmakingManager.joinQueue(player1);

    matchmakingManager.joinQueue(player2);

    const session = matchmakingManager.tryMatch();

    const battlePlayer1 = session.battle.getPlayer('1');

    const battlePlayer2 = session.battle.getPlayer('2');

    assert.equal(battlePlayer1.tokenId, '101');

    assert.equal(battlePlayer2.tokenId, '202');

    assert.equal(battlePlayer1.card.id, 'card1');

    assert.equal(battlePlayer2.card.id, 'card2');

    assert.equal(battlePlayer1.card.hp, 150);

    assert.equal(battlePlayer1.card.maxHp, 150);

    assert.equal(battlePlayer2.card.hp, 120);

    assert.equal(battlePlayer2.card.maxHp, 120);

    assert.equal(

        battlePlayer1.card.moves[0].danno,

        30

    );

    assert.equal(

        battlePlayer2.card.moves[0].danno,

        25

    );

    assert.equal(
        battlePlayer1.walletAddress,
        'wallet1'
    );

    assert.equal(
        battlePlayer2.walletAddress,
        'wallet2'
    );

    console.log(
        'TEST 84 SUPERATO - Carte selezionate conservate'
    );

});

test('Conservazione carte selezionate durante abbinamento', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = createPlayer('1');

    const player2 = createPlayer('2');

    player1.tokenId = '101';

    player1.card.hp = 150;

    player1.card.mossaPersonalizzata.danno = 30;

    player2.tokenId = '202';

    player2.card.hp = 120;

    player2.card.mossaPersonalizzata.danno = 25;

    matchmakingManager.joinQueue(player1);

    matchmakingManager.joinQueue(player2);

    const session = matchmakingManager.tryMatch();

    const battlePlayer1 = session.battle.getPlayer('1');

    const battlePlayer2 = session.battle.getPlayer('2');

    assert.equal(battlePlayer1.tokenId, '101');

    assert.equal(battlePlayer2.tokenId, '202');

    assert.equal(battlePlayer1.card.id, 'card1');

    assert.equal(battlePlayer2.card.id, 'card2');

    assert.equal(battlePlayer1.card.hp, 150);

    assert.equal(battlePlayer1.card.maxHp, 150);

    assert.equal(battlePlayer2.card.hp, 120);

    assert.equal(battlePlayer2.card.maxHp, 120);

    assert.equal(

        battlePlayer1.card.moves[0].danno,

        30

    );

    assert.equal(

        battlePlayer2.card.moves[0].danno,

        25

    );

    assert.equal(
        battlePlayer1.walletAddress,
        'wallet1'
    );

    assert.equal(
        battlePlayer2.walletAddress,
        'wallet2'
    );

    console.log(
        'TEST 84 SUPERATO - Carte selezionate conservate'
    );

});

test('Terzo giocatore rimane nella coda dopo abbinamento', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const session = matchmakingManager.tryMatch();

    assert.deepEqual(

        session.battle.players.map(
            player => player.userId
        ),

        ['1', '2']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    assert.equal(
        battleManager.isPlayerInBattle('3'),
        false
    );

    assert.equal(
        matchmakingManager.tryMatch(),
        null
    );

    console.log(
        'TEST 86 SUPERATO - Terzo giocatore rimane in attesa'
    );

});

test('Creazione di due battaglie consecutive tramite FIFO', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['5', '2', '8', '1']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    const sessionA = matchmakingManager.tryMatch();

    assert.deepEqual(

        sessionA.battle.players.map(
            player => player.userId
        ),

        ['5', '2']

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['8', '1']

    );

    const sessionB = matchmakingManager.tryMatch();

    assert.deepEqual(

        sessionB.battle.players.map(
            player => player.userId
        ),

        ['8', '1']

    );

    assert.notEqual(
        sessionA.battle.id,
        sessionB.battle.id
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    assert.equal(
        battleManager.getPlayerCount(),
        4
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('5'),
        sessionA
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('8'),
        sessionB
    );

    console.log(
        'TEST 87 SUPERATO - Due battaglie create secondo FIFO'
    );

});

test('Abbinamenti con numero dispari di giocatori', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['1', '2', '3', '4', '5']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    const sessionA = matchmakingManager.tryMatch();

    const sessionB = matchmakingManager.tryMatch();

    const sessionC = matchmakingManager.tryMatch();

    assert.notEqual(sessionA, null);

    assert.notEqual(sessionB, null);

    assert.equal(sessionC, null);

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    assert.equal(
        battleManager.getPlayerCount(),
        4
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('5'),
        true
    );

    assert.equal(
        battleManager.isPlayerInBattle('5'),
        false
    );

    console.log(
        'TEST 88 SUPERATO - Numero dispari gestito'
    );

});

test('Nuovo ingresso in coda dopo abbinamento impedito', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    for (const userId of ['1', '2']) {

        assert.throws(

            () => matchmakingManager.joinQueue(
                createPlayer(userId)
            ),

            /Il giocatore è già impegnato in una battaglia/

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(

        session.battle.state,

        BattleState.WAITING_FOR_DEPOSITS

    );

    console.log(
        'TEST 90 SUPERATO - Nuova ricerca non consentita'
    );

});

test('Annullamento ricerca dopo abbinamento completato', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    assert.equal(
        matchmakingManager.leaveQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.leaveQueue('2'),
        false
    );

    assert.equal(

        session.battle.state,

        BattleState.WAITING_FOR_DEPOSITS

    );

    assert.equal(
        session.battle.cancelReason,
        null
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    console.log(
        'TEST 91 SUPERATO - Annullamento tardivo non altera battaglia'
    );

});

test('Conservazione della coda se creazione battaglia fallisce', (t) => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const createBattleMock = t.mock.method(

        battleManager,

        'createBattle',

        () => {

            throw new Error(
                'Errore simulato durante creazione battaglia'
            );

        }

    );

    assert.throws(

        () => matchmakingManager.tryMatch(),

        /Errore simulato durante creazione battaglia/

    );

    assert.equal(
        createBattleMock.mock.callCount(),
        1
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['1', '2', '3']

    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        player2
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        battleManager.getPlayerCount(),
        0
    );

    console.log(
        'TEST 92 SUPERATO - Coda conservata dopo errore'
    );

});

test('Nuovo tentativo di abbinamento dopo errore temporaneo', (t) => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const createBattleMock = t.mock.method(

        battleManager,

        'createBattle',

        () => {

            throw new Error('Errore temporaneo');

        }

    );

    assert.throws(

        () => matchmakingManager.tryMatch(),

        /Errore temporaneo/

    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        player2
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    createBattleMock.mock.restore();

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.deepEqual(

        session.battle.players.map(
            player => player.userId
        ),

        ['1', '2']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    console.log(
        'TEST 93 SUPERATO - Nuovo tentativo riuscito'
    );

});

test('Creazione battaglia escludendo giocatori non disponibili', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    matchmakingManager.joinQueue(createPlayer('4'));

    const existingSession = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('5')

    );

    const newSession = matchmakingManager.tryMatch();

    assert.notEqual(newSession, null);

    assert.deepEqual(

        newSession.battle.players.map(
            player => player.userId
        ),

        ['2', '3']

    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('1'),
        existingSession
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('2'),
        newSession
    );

    assert.deepEqual(

    Array.from(matchmakingManager.queue.keys()),

    ['4']

);

assert.equal(

    matchmakingManager.isPlayerInQueue('1'),

    false

);

assert.equal(

    matchmakingManager.getQueueSize(),

    1

);



    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    assert.equal(
        battleManager.getPlayerCount(),
        4
    );

    console.log(
        'TEST 94 SUPERATO - Giocatore non disponibile escluso'
    );

});

test('Nessuna creazione con un solo giocatore disponibile', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    const existingSession = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const session = matchmakingManager.tryMatch();

    assert.equal(session, null);

    assert.equal(

    matchmakingManager.getQueueSize(),

    1

);

assert.deepEqual(

    Array.from(matchmakingManager.queue.keys()),

    ['3']

);

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        battleManager.getPlayerCount(),
        2
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('1'),
        existingSession
    );

    assert.equal(
        battleManager.isPlayerInBattle('3'),
        false
    );

    console.log(
        'TEST 95 SUPERATO - Nessuna coppia disponibile'
    );

});

test('Creazione battaglia senza interferire con combattimento attivo', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const sessionA = createStartedBattle(

        battleManager,

        '1',

        '2'

    );

    try {

        t.mock.timers.tick(5000);

        const originalDeadline =
            sessionA.turnManager.deadline;

        const originalRemainingTime =
            sessionA.getRemainingTime();

        matchmakingManager.joinQueue(createPlayer('3'));

        matchmakingManager.joinQueue(createPlayer('4'));

        matchmakingManager.joinQueue(createPlayer('5'));

        const sessionB = matchmakingManager.tryMatch();

        assert.notEqual(sessionB, null);

        assert.equal(

            sessionA.battle.state,

            BattleState.IN_PROGRESS

        );

        assert.equal(

            sessionB.battle.state,

            BattleState.WAITING_FOR_DEPOSITS

        );

        assert.equal(
            sessionA.turnManager.isRunning(),
            true
        );

        assert.equal(
            sessionB.turnManager.isRunning(),
            false
        );

        assert.equal(

            sessionA.turnManager.deadline,

            originalDeadline

        );

        assert.equal(

            sessionA.getRemainingTime(),

            originalRemainingTime

        );

        assert.equal(
            battleManager.getBattleCount(),
            2
        );

        assert.equal(
            battleManager.getPlayerCount(),
            4
        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            1
        );

        assert.equal(
            matchmakingManager.isPlayerInQueue('5'),
            true
        );

        const currentPlayer =
            sessionA.battle.getCurrentPlayer();

        battleManager.executeMove(

            sessionA.battle.id,

            currentPlayer.userId,

            `attack${currentPlayer.userId}`,

            sessionA.battle.turnNumber

        );

        assert.equal(
            sessionA.battle.turnNumber,
            2
        );

        assert.equal(
            sessionB.battle.turnNumber,
            0
        );

        console.log(
            'TEST 96 SUPERATO - Isolamento tra matchmaking e combattimento'
        );

    } finally {

        sessionA.stop();

    }

});

test('Pulizia dei giocatori non disponibili con coda vuota', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(removedPlayers, []);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 97 SUPERATO - Pulizia coda vuota'
    );

});

test('Pulizia con tutti i giocatori disponibili', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(removedPlayers, []);

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['1', '2', '3']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 98 SUPERATO - Giocatori disponibili conservati'
    );

});

test('Rimozione di un giocatore non più disponibile', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('4')

    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(removedPlayers, ['1']);

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2', '3']

    );

    assert.strictEqual(

        battleManager.getBattleByPlayer('1'),

        session

    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 99 SUPERATO - Giocatore non disponibile rimosso'
    );

});

test('Rimozione di giocatori non disponibili consecutivi', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['1', '2', '3', '4', '5']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    battleManager.createBattle(

        createPlayer('3'),

        createPlayer('6')

    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(

        removedPlayers,

        ['1', '2', '3']

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['4', '5']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    console.log(
        'TEST 100 SUPERATO - Rimozioni consecutive corrette'
    );

});

test('Pulizia con tutti i giocatori non disponibili', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['1', '2', '3', '4']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    battleManager.createBattle(

        createPlayer('3'),

        createPlayer('4')

    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(

        removedPlayers,

        ['1', '2', '3', '4']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingManager.findMatch(),
        null
    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    assert.equal(
        battleManager.getPlayerCount(),
        4
    );

    console.log(
        'TEST 101 SUPERATO - Tutte le registrazioni obsolete eliminate'
    );

});

test('Conservazione ordine FIFO dopo pulizia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['5', '2', '8', '1', '3']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    battleManager.createBattle(

        createPlayer('2'),

        createPlayer('1')

    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(

        removedPlayers,

        ['2', '1']

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['5', '8', '3']

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '5');

    assert.equal(match.player2.userId, '8');

    console.log(
        'TEST 102 SUPERATO - Ordine FIFO conservato dopo pulizia'
    );

});

test('Conservazione dati dei giocatori disponibili dopo pulizia', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    t.mock.timers.tick(5000);

    matchmakingManager.joinQueue(createPlayer('2'));

    t.mock.timers.tick(5000);

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    battleManager.createBattle(

        createPlayer('2'),

        createPlayer('4')

    );

    t.mock.timers.tick(5000);

    matchmakingManager.removeUnavailablePlayers();

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('1'),

        player1

    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('3'),

        player3

    );

    assert.equal(player1.joinedAt.getTime(), 0);

    assert.equal(player3.joinedAt.getTime(), 10000);

    assert.equal(player1.tokenId, '1');

    assert.equal(player3.tokenId, '3');

    assert.equal(player1.card.hp, 100);

    assert.equal(player3.card.hp, 100);

    console.log(
        'TEST 103 SUPERATO - Dati dei giocatori disponibili conservati'
    );

});

test('Esecuzione ripetuta della pulizia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('3')

    );

    const firstCleanup =
        matchmakingManager.removeUnavailablePlayers();

    const secondCleanup =
        matchmakingManager.removeUnavailablePlayers();

    const thirdCleanup =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(firstCleanup, ['1']);

    assert.deepEqual(secondCleanup, []);

    assert.deepEqual(thirdCleanup, []);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('2'),
        true
    );

    console.log(
        'TEST 104 SUPERATO - Pulizia ripetuta gestita'
    );

});

test('Pulizia giocatore con battaglia SETTLED registrata', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = createStartedBattle(

        battleManager,

        '1',

        '3'

    );

    const battle = session.battle;

    try {

        battleManager.surrender(battle.id, '3');

        battleManager.confirmSettlement(battle.id);

        assert.equal(
            battle.state,
            BattleState.SETTLED
        );

        const removedPlayers =
            matchmakingManager.removeUnavailablePlayers();

        assert.deepEqual(removedPlayers, ['1']);

        assert.equal(
            matchmakingManager.isPlayerInQueue('1'),
            false
        );

        assert.equal(
            matchmakingManager.isPlayerInQueue('2'),
            true
        );

        assert.equal(
            battleManager.isPlayerInBattle('1'),
            true
        );

        assert.equal(
            battleManager.canRemoveBattle(battle.id),
            true
        );

        console.log(
            'TEST 105 SUPERATO - Registrazione obsoleta con SETTLED rimossa'
        );

    } finally {

        session.stop();

    }

});

test('Pulizia giocatore con restituzione NFT pendente', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('3')

    );

    const battle = session.battle;

    battleManager.confirmDeposit(battle.id, '1');

    battleManager.cancelBattle(battle.id);

    const originalResult =
        battleManager.getBattleResult(battle.id);

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(removedPlayers, ['1']);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        battle.state,
        BattleState.CANCELLED
    );

    assert.equal(
        battleManager.areRefundsCompleted(battle.id),
        false
    );

    assert.deepEqual(

        battleManager.getBattleResult(battle.id),

        originalResult

    );

    console.log(
        'TEST 106 SUPERATO - Registrazione obsoleta con refund pendente rimossa'
    );

});

test('Pulizia automatica prima della creazione della battaglia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    for (const userId of ['1', '2', '3', '4']) {

        matchmakingManager.joinQueue(
            createPlayer(userId)
        );

    }

    const existingSession = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('5')

    );

    const newSession = matchmakingManager.tryMatch();

    assert.notEqual(newSession, null);

    assert.deepEqual(

        newSession.battle.players.map(
            player => player.userId
        ),

        ['2', '3']

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['4']

    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.strictEqual(

        battleManager.getBattleByPlayer('1'),

        existingSession

    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    console.log(
        'TEST 107 SUPERATO - Pulizia automatica durante abbinamento'
    );

});

test('Pulizia automatica senza coppia disponibile', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('2')

    );

    const session = matchmakingManager.tryMatch();

    assert.equal(session, null);

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['3']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 108 SUPERATO - Pulizia effettuata senza abbinamento'
    );

});

test('Conservazione giocatori disponibili dopo pulizia ed errore', (t) => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const player4 = matchmakingManager.joinQueue(
        createPlayer('4')
    );

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('5')

    );

    const createBattleMock = t.mock.method(

        battleManager,

        'createBattle',

        () => {

            throw new Error('Errore temporaneo');

        }

    );

    assert.throws(

        () => matchmakingManager.tryMatch(),

        /Errore temporaneo/

    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2', '3', '4']

    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('2'),

        player2

    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('3'),

        player3

    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('4'),

        player4

    );

    assert.equal(
        createBattleMock.mock.callCount(),
        1
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 109 SUPERATO - Giocatori disponibili conservati dopo errore'
    );

});

test('Ricerca obsoleta non riattivata dopo rimozione battaglia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('3')

    );

    const battleId = session.battle.id;

    matchmakingManager.removeUnavailablePlayers();

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    battleManager.cancelBattle(battleId);

    battleManager.removeBattle(battleId);

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        false
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.findMatch(),
        null
    );

    assert.equal(
        matchmakingManager.tryMatch(),
        null
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 110 SUPERATO - Ricerca eliminata non riattivata'
    );

});

test('Nuova ricerca dopo eliminazione registrazione obsoleta', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const oldSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    t.mock.timers.tick(5000);

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = battleManager.createBattle(

        createPlayer('1'),

        createPlayer('3')

    );

    matchmakingManager.removeUnavailablePlayers();

    battleManager.cancelBattle(session.battle.id);

    battleManager.removeBattle(session.battle.id);

    t.mock.timers.tick(10000);

    const player = createPlayer('1');

    player.tokenId = '101';

    player.card._id = 'card101';

    const newSearch =
        matchmakingManager.joinQueue(player);

    assert.notStrictEqual(newSearch, oldSearch);

    assert.equal(newSearch.tokenId, '101');

    assert.equal(newSearch.card._id, 'card101');

    assert.equal(newSearch.joinedAt.getTime(), 15000);

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2', '1']

    );

    const newSession = matchmakingManager.tryMatch();

    assert.equal(

        newSession.battle.getPlayer('1').tokenId,

        '101'

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 111 SUPERATO - Nuova ricerca indipendente dalla precedente'
    );

});

test('Pulizia senza interferire con combattimento attivo', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    const session = createStartedBattle(

        battleManager,

        '1',

        '4'

    );

    const battle = session.battle;

    try {

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalRemainingTime =
            session.getRemainingTime();

        const originalTurnNumber =
            battle.turnNumber;

        const removedPlayers =
            matchmakingManager.removeUnavailablePlayers();

        assert.deepEqual(removedPlayers, ['1']);

        assert.deepEqual(

            Array.from(matchmakingManager.queue.keys()),

            ['2', '3']

        );

        assert.equal(
            battle.state,
            BattleState.IN_PROGRESS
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

        assert.equal(

            battle.turnNumber,

            originalTurnNumber

        );

        const currentPlayer =
            battle.getCurrentPlayer();

        battleManager.executeMove(

            battle.id,

            currentPlayer.userId,

            `attack${currentPlayer.userId}`,

            battle.turnNumber

        );

        assert.equal(

            battle.turnNumber,

            originalTurnNumber + 1

        );

        console.log(
            'TEST 112 SUPERATO - Pulizia isolata dal combattimento'
        );

    } finally {

        session.stop();

    }

});

test('Generazione identificativo della ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        typeof player.searchId,
        'string'
    );

    assert.ok(player.searchId.length > 0);

    assert.equal(

        matchmakingManager.getQueuedPlayer('1').searchId,

        player.searchId

    );

    console.log(
        'TEST 113 SUPERATO - Identificativo ricerca generato'
    );

});

test('Validità formato UUID della ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    assert.match(
        player.searchId,
        uuidPattern
    );

    assert.equal(
        player.searchId.length,
        36
    );

    console.log(
        'TEST 114 SUPERATO - Formato UUID valido'
    );

});

test('Identificativi differenti per giocatori differenti', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const searchIds = new Set([

        player1.searchId,

        player2.searchId,

        player3.searchId

    ]);

    assert.equal(searchIds.size, 3);

    assert.equal(
        matchmakingManager.getQueueSize(),
        3
    );

    console.log(
        'TEST 115 SUPERATO - Identificativi differenti'
    );

});

test('Nuovo identificativo dopo annullamento ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const firstSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(

        matchmakingManager.leaveQueue('1'),

        true

    );

    const secondSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(

        firstSearch.userId,

        secondSearch.userId

    );

    assert.notEqual(

        firstSearch.searchId,

        secondSearch.searchId

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(

        matchmakingManager.getQueuedPlayer('1'),

        secondSearch

    );

    console.log(
        'TEST 116 SUPERATO - Nuova ricerca con nuovo identificativo'
    );

});

test('Conservazione identificativo dopo ingresso duplicato', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const originalSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const originalSearchId = originalSearch.searchId;

    assert.throws(

        () => matchmakingManager.joinQueue(
            createPlayer('1')
        ),

        /Il giocatore è già presente nella coda/

    );

    const currentSearch =
        matchmakingManager.getQueuedPlayer('1');

    assert.strictEqual(
        currentSearch,
        originalSearch
    );

    assert.equal(
        currentSearch.searchId,
        originalSearchId
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 117 SUPERATO - Identificativo originale conservato'
    );

});

test('Identificativo ricerca generato esclusivamente dal server', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = createPlayer('1');

    player.searchId = 'identificativo-esterno';

    const queuedPlayer =
        matchmakingManager.joinQueue(player);

    assert.notEqual(

        queuedPlayer.searchId,

        'identificativo-esterno'

    );

    assert.equal(

        player.searchId,

        'identificativo-esterno'

    );

    assert.equal(
        queuedPlayer.userId,
        '1'
    );

    console.log(
        'TEST 118 SUPERATO - Identificativo generato dal server'
    );

});

test('Conservazione identificativi durante ricerca FIFO', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const originalSearchId1 = player1.searchId;

    const originalSearchId2 = player2.searchId;

    const firstMatch = matchmakingManager.findMatch();

    const secondMatch = matchmakingManager.findMatch();

    assert.equal(

        firstMatch.player1.searchId,

        originalSearchId1

    );

    assert.equal(

        firstMatch.player2.searchId,

        originalSearchId2

    );

    assert.equal(

        secondMatch.player1.searchId,

        originalSearchId1

    );

    assert.equal(

        secondMatch.player2.searchId,

        originalSearchId2

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    console.log(
        'TEST 119 SUPERATO - Identificativi conservati durante FIFO'
    );

});

test('Conservazione identificativi dopo pulizia della coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const searchId2 = player2.searchId;

    const searchId3 = player3.searchId;

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('4')

    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(
        removedPlayers,
        ['1']
    );

    assert.equal(

        matchmakingManager.getQueuedPlayer('2').searchId,

        searchId2

    );

    assert.equal(

        matchmakingManager.getQueuedPlayer('3').searchId,

        searchId3

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['2', '3']

    );

    console.log(
        'TEST 120 SUPERATO - Identificativi conservati dopo pulizia'
    );

});

test('Conservazione identificativi dopo errore di abbinamento', (t) => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const searchId1 = player1.searchId;

    const searchId2 = player2.searchId;

    t.mock.method(

        battleManager,

        'createBattle',

        () => {

            throw new Error('Errore temporaneo');

        }

    );

    assert.throws(

        () => matchmakingManager.tryMatch(),

        /Errore temporaneo/

    );

    assert.equal(

        matchmakingManager.getQueuedPlayer('1').searchId,

        searchId1

    );

    assert.equal(

        matchmakingManager.getQueuedPlayer('2').searchId,

        searchId2

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 121 SUPERATO - Identificativi conservati dopo errore'
    );

});

test('Creazione battaglia con ricerche identificate', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.notEqual(

        session.battle.id,

        player1.searchId

    );

    assert.notEqual(

        session.battle.id,

        player2.searchId

    );

    assert.equal(

        session.battle.state,

        BattleState.WAITING_FOR_DEPOSITS

    );

    assert.deepEqual(

        session.battle.players.map(
            player => player.userId
        ),

        ['1', '2']

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 122 SUPERATO - Compatibilità con creazione battaglia'
    );



});

test('Nuovo identificativo dopo rimozione battaglia', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const firstSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    const battleId = session.battle.id;

    battleManager.cancelBattle(battleId);

    battleManager.removeBattle(battleId);

    assert.equal(

        battleManager.isPlayerInBattle('1'),

        false

    );

    const secondSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.notEqual(

        firstSearch.searchId,

        secondSearch.searchId

    );

    assert.equal(
        secondSearch.userId,
        '1'
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    console.log(
        'TEST 123 SUPERATO - Nuovo identificativo dopo battaglia'
    );

});

test('Identificativi differenti nello stesso millisecondo', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    assert.equal(
        player1.joinedAt.getTime(),
        0
    );

    assert.equal(
        player2.joinedAt.getTime(),
        0
    );

    assert.equal(
        player3.joinedAt.getTime(),
        0
    );

    const searchIds = new Set([

        player1.searchId,

        player2.searchId,

        player3.searchId

    ]);

    assert.equal(searchIds.size, 3);

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['1', '2', '3']

    );

    console.log(
        'TEST 124 SUPERATO - Identificativi indipendenti dal timestamp'
    );

});

test('Annullamento ricerca con identificativo corretto', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const result = matchmakingManager.cancelSearch(
        '1',
        player.searchId
    );

    assert.equal(result, true);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer('1'),
        null
    );

    console.log(
        'TEST 125 SUPERATO - Ricerca correttamente annullata'
    );

});

test('Annullamento ricerca con identificativo errato impedito', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const result = matchmakingManager.cancelSearch(
        '1',
        'identificativo-errato'
    );

    assert.equal(result, false);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    console.log(
        'TEST 126 SUPERATO - Identificativo errato rifiutato'
    );

});

test('Annullamento ricerca di giocatore non presente', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const result = matchmakingManager.cancelSearch(
        '2',
        player.searchId
    );

    assert.equal(result, false);

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        true
    );

    console.log(
        'TEST 127 SUPERATO - Giocatore inesistente gestito'
    );

});

test('Annullamento ricerca con identificativi mancanti', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const invalidSearchIds = [
        null,
        undefined,
        '',
        '   '
    ];

    for (const searchId of invalidSearchIds) {

        assert.equal(

            matchmakingManager.cancelSearch(
                '1',
                searchId
            ),

            false

        );

    }

    for (const userId of [null, undefined, '', '   ']) {

        assert.equal(

            matchmakingManager.cancelSearch(
                userId,
                player.searchId
            ),

            false

        );

    }

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    console.log(
        'TEST 128 SUPERATO - Identificativi mancanti gestiti'
    );

});

test('Annullamento ricerca con searchId di tipo non valido', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const invalidSearchIds = [
        123,
        0,
        true,
        false,
        {},
        [],
        new String(player.searchId)
    ];

    for (const searchId of invalidSearchIds) {

        assert.equal(

            matchmakingManager.cancelSearch(
                '1',
                searchId
            ),

            false

        );

    }

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 129 SUPERATO - Tipi non validi rifiutati'
    );

});

test('Normalizzazione userId durante annullamento ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const result = matchmakingManager.cancelSearch(
        1,
        player.searchId
    );

    assert.equal(result, true);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    console.log(
        'TEST 130 SUPERATO - UserId normalizzato'
    );

});

test('Annullamento con searchId appartenente a un altro giocatore', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '1',
            player2.searchId
        ),

        false

    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '2',
            player1.searchId
        ),

        false

    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        player1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        player2
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    console.log(
        'TEST 131 SUPERATO - Associazione userId e searchId rispettata'
    );

});

test('Annullamento ripetuto della stessa ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const firstResult = matchmakingManager.cancelSearch(
        '1',
        player.searchId
    );

    const secondResult = matchmakingManager.cancelSearch(
        '1',
        player.searchId
    );

    const thirdResult = matchmakingManager.cancelSearch(
        '1',
        player.searchId
    );

    assert.equal(firstResult, true);

    assert.equal(secondResult, false);

    assert.equal(thirdResult, false);

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 132 SUPERATO - Annullamento ripetuto gestito'
    );

});

test('Conservazione ordine FIFO dopo annullamento identificato', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    matchmakingManager.joinQueue(createPlayer('5'));

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    matchmakingManager.joinQueue(createPlayer('8'));

    matchmakingManager.joinQueue(createPlayer('1'));

    assert.equal(

        matchmakingManager.cancelSearch(
            '2',
            player2.searchId
        ),

        true

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['5', '8', '1']

    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '5');

    assert.equal(match.player2.userId, '8');

    console.log(
        'TEST 133 SUPERATO - Ordine FIFO conservato'
    );

});

test('Conservazione dati dopo annullamento rifiutato', (t) => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: 0

    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const originalData = structuredClone(player);

    t.mock.timers.tick(10000);

    assert.equal(

        matchmakingManager.cancelSearch(
            '1',
            'searchId-errato'
        ),

        false

    );

    const currentPlayer =
        matchmakingManager.getQueuedPlayer('1');

    assert.strictEqual(
        currentPlayer,
        player
    );

    assert.deepEqual(
        currentPlayer,
        originalData
    );

    assert.equal(
        currentPlayer.joinedAt.getTime(),
        0
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 134 SUPERATO - Dati originali conservati'
    );

});

test('Annullamento identificato dopo abbinamento completato', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.equal(

        matchmakingManager.cancelSearch(
            '1',
            player1.searchId
        ),

        false

    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '2',
            player2.searchId
        ),

        false

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('1'),
        session
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('2'),
        session
    );

    assert.equal(

        session.battle.state,

        BattleState.WAITING_FOR_DEPOSITS

    );

    console.log(
        'TEST 135 SUPERATO - Battaglia creata non alterata'
    );

});

test('Compatibilità tra leaveQueue e cancelSearch', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    assert.equal(

        matchmakingManager.leaveQueue('1'),

        true

    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '1',
            player1.searchId
        ),

        false

    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '2',
            player2.searchId
        ),

        true

    );

    assert.equal(

        matchmakingManager.leaveQueue('2'),

        false

    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 136 SUPERATO - Metodi di rimozione compatibili'
    );

});
test('Compatibilità annullamento identificato e pulizia automatica', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const player1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    matchmakingManager.joinQueue(createPlayer('3'));

    battleManager.createBattle(

        createPlayer('1'),

        createPlayer('4')

    );

    const removedPlayers =
        matchmakingManager.removeUnavailablePlayers();

    assert.deepEqual(
        removedPlayers,
        ['1']
    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '1',
            player1.searchId
        ),

        false

    );

    assert.equal(

        matchmakingManager.cancelSearch(
            '2',
            player2.searchId
        ),

        true

    );

    assert.deepEqual(

        Array.from(matchmakingManager.queue.keys()),

        ['3']

    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 137 SUPERATO - Compatibilità con pulizia automatica'
    );

});

test('Annullamento identificato senza interferire con combattimento', (t) => {

    t.mock.timers.enable({

        apis: ['setTimeout', 'Date'],

        now: 0

    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const session = createStartedBattle(

        battleManager,

        '1',

        '2'

    );

    const battle = session.battle;

    try {

        const player3 = matchmakingManager.joinQueue(
            createPlayer('3')
        );

        matchmakingManager.joinQueue(
            createPlayer('4')
        );

        t.mock.timers.tick(5000);

        const originalDeadline =
            session.turnManager.deadline;

        const originalRemainingTime =
            session.getRemainingTime();

        const originalTurnNumber =
            battle.turnNumber;

        assert.equal(

            matchmakingManager.cancelSearch(
                '3',
                player3.searchId
            ),

            true

        );

        assert.equal(

            matchmakingManager.cancelSearch(
                '1',
                player3.searchId
            ),

            false

        );

        assert.deepEqual(

            Array.from(matchmakingManager.queue.keys()),

            ['4']

        );

        assert.equal(

            battle.state,

            BattleState.IN_PROGRESS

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

        assert.equal(

            battle.turnNumber,

            originalTurnNumber

        );

        const currentPlayer =
            battle.getCurrentPlayer();

        battleManager.executeMove(

            battle.id,

            currentPlayer.userId,

            `attack${currentPlayer.userId}`,

            battle.turnNumber

        );

        assert.equal(

            battle.turnNumber,

            originalTurnNumber + 1

        );

        console.log(
            'TEST 138 SUPERATO - Combattimento non influenzato'
        );

    } finally {

        session.stop();

    }

});

test('Annullamento obsoleto dopo nuova ricerca', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const firstSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', firstSearch.searchId),
        true
    );

    const secondSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.notEqual(
        firstSearch.searchId,
        secondSearch.searchId
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', firstSearch.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        secondSearch
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 139 SUPERATO - Annullamento obsoleto impedito'
    );

});

test('Annullamenti obsoleti ripetuti senza effetti', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const firstSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', firstSearch.searchId),
        true
    );

    const secondSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    for (let i = 0; i < 10; i++) {

        assert.equal(
            matchmakingManager.cancelSearch('1', firstSearch.searchId),
            false
        );

        assert.strictEqual(
            matchmakingManager.getQueuedPlayer('1'),
            secondSearch
        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            1
        );

    }

    assert.equal(
        matchmakingManager.cancelSearch('1', secondSearch.searchId),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 140 SUPERATO - Annullamenti obsoleti ripetuti gestiti'
    );

});

test('Protezione dopo tre ricerche consecutive', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchB.searchId),
        true
    );

    const searchC = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const searchIds = new Set([
        searchA.searchId,
        searchB.searchId,
        searchC.searchId
    ]);

    assert.equal(searchIds.size, 3);

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchB.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchC
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchC.searchId),
        true
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 141 SUPERATO - Ricerche consecutive protette'
    );

});

test('Nuova carta protetta da annullamento obsoleto', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const playerA = createPlayer('1');

    playerA.tokenId = '101';

    playerA.card._id = 'card101';

    playerA.card.hp = 100;

    const searchA = matchmakingManager.joinQueue(playerA);

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    const playerB = createPlayer('1');

    playerB.tokenId = '202';

    playerB.card._id = 'card202';

    playerB.card.hp = 150;

    playerB.card.mossaPersonalizzata.danno = 30;

    const searchB = matchmakingManager.joinQueue(playerB);

    const originalData = structuredClone(searchB);

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    const currentSearch =
        matchmakingManager.getQueuedPlayer('1');

    assert.strictEqual(currentSearch, searchB);

    assert.deepEqual(currentSearch, originalData);

    assert.equal(currentSearch.tokenId, '202');

    assert.equal(currentSearch.card._id, 'card202');

    assert.equal(currentSearch.card.hp, 150);

    assert.equal(
        currentSearch.card.mossaPersonalizzata.danno,
        30
    );

    console.log(
        'TEST 142 SUPERATO - Nuova carta selezionata protetta'
    );

});

test('Timestamp nuova ricerca protetto da annullamento obsoleto', (t) => {

    t.mock.timers.enable({
        apis: ['Date'],
        now: 0
    });

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(searchA.joinedAt.getTime(), 0);

    t.mock.timers.tick(5000);

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    t.mock.timers.tick(10000);

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(searchB.joinedAt.getTime(), 15000);

    t.mock.timers.tick(5000);

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchB
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer('1').joinedAt.getTime(),
        15000
    );

    console.log(
        'TEST 143 SUPERATO - Timestamp nuova ricerca conservato'
    );

});

test('Priorità FIFO protetta da annullamento obsoleto', () => {

    const matchmakingManager = new MatchmakingManager(
        new BattleManager()
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    matchmakingManager.joinQueue(createPlayer('2'));

    matchmakingManager.joinQueue(createPlayer('3'));

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.deepEqual(
        Array.from(matchmakingManager.queue.keys()),
        ['2', '3', '1']
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.deepEqual(
        Array.from(matchmakingManager.queue.keys()),
        ['2', '3', '1']
    );

    const match = matchmakingManager.findMatch();

    assert.equal(match.player1.userId, '2');

    assert.equal(match.player2.userId, '3');

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchB
    );

    console.log(
        'TEST 144 SUPERATO - Priorità FIFO protetta'
    );

});

test('Abbinamento dopo annullamento obsoleto', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    const player = createPlayer('1');

    player.tokenId = '202';

    const searchB = matchmakingManager.joinQueue(player);

    matchmakingManager.joinQueue(createPlayer('2'));

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchB
    );

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.equal(
        session.battle.getPlayer('1').tokenId,
        '202'
    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 145 SUPERATO - Abbinamento dopo richiesta obsoleta'
    );

});

test('Annullamenti obsoleti dopo abbinamento senza effetti', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const opponentSearch = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    for (const searchId of [
        searchA.searchId,
        searchB.searchId
    ]) {

        assert.equal(
            matchmakingManager.cancelSearch('1', searchId),
            false
        );

    }

    assert.equal(
        matchmakingManager.cancelSearch('2', opponentSearch.searchId),
        false
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('1'),
        session
    );

    assert.strictEqual(
        battleManager.getBattleByPlayer('2'),
        session
    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 146 SUPERATO - Battaglia protetta da richieste obsolete'
    );

});

test('Nuova ricerca dopo battaglia annullata protetta', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    const battleId = session.battle.id;

    battleManager.cancelBattle(battleId);

    battleManager.removeBattle(battleId);

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.notEqual(
        searchA.searchId,
        searchB.searchId
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchB
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 147 SUPERATO - Ricerca dopo battaglia annullata protetta'
    );

});

test('Nuova ricerca dopo battaglia conclusa protetta', (t) => {

    t.mock.timers.enable({
        apis: ['setTimeout', 'Date'],
        now: 0
    });

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    const battleId = session.battle.id;

    try {

        battleManager.confirmDeposit(battleId, '1');

        battleManager.confirmDeposit(battleId, '2');

        battleManager.startBattle(battleId);

        battleManager.surrender(battleId, '2');

        assert.equal(
            session.battle.state,
            BattleState.FINISHED
        );

        battleManager.confirmSettlement(battleId);

        assert.equal(
            session.battle.state,
            BattleState.SETTLED
        );

        battleManager.removeBattle(battleId);

        const searchB = matchmakingManager.joinQueue(
            createPlayer('1')
        );

        assert.notEqual(
            searchA.searchId,
            searchB.searchId
        );

        assert.equal(
            matchmakingManager.cancelSearch('1', searchA.searchId),
            false
        );

        assert.strictEqual(
            matchmakingManager.getQueuedPlayer('1'),
            searchB
        );

        assert.equal(
            matchmakingManager.getQueueSize(),
            1
        );

        assert.equal(
            battleManager.getBattleCount(),
            0
        );

        console.log(
            'TEST 148 SUPERATO - Ricerca dopo battaglia conclusa protetta'
        );

    } finally {

        session.stop();

    }

});

test('Nuova ricerca dopo pulizia protetta da annullamento obsoleto', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const session = battleManager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.deepEqual(
        matchmakingManager.removeUnavailablePlayers(),
        ['1']
    );

    assert.equal(
        matchmakingManager.getQueuedPlayer('1'),
        null
    );

    battleManager.cancelBattle(session.battle.id);

    battleManager.removeBattle(session.battle.id);

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.notEqual(
        searchA.searchId,
        searchB.searchId
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchB
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    console.log(
        'TEST 149 SUPERATO - Ricerca dopo pulizia protetta'
    );

});

test('Protezione ricerca dopo errore temporaneo di abbinamento', (t) => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        true
    );

    const searchB = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const opponentSearch = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const mock = t.mock.method(
        battleManager,
        'createBattle',
        () => {
            throw new Error('Errore temporaneo');
        }
    );

    assert.throws(
        () => matchmakingManager.tryMatch(),
        /Errore temporaneo/
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        searchB
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        opponentSearch
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    assert.equal(
        battleManager.getBattleCount(),
        0
    );

    mock.mock.restore();

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    console.log(
        'TEST 150 SUPERATO - Ricerca protetta dopo errore temporaneo'
    );

});

test('Isolamento identificativi tra istanze matchmaking', () => {

    const managerA = new MatchmakingManager(
        new BattleManager()
    );

    const managerB = new MatchmakingManager(
        new BattleManager()
    );

    const searchA = managerA.joinQueue(
        createPlayer('1')
    );

    const searchB = managerB.joinQueue(
        createPlayer('1')
    );

    assert.notEqual(
        searchA.searchId,
        searchB.searchId
    );

    assert.equal(
        managerA.cancelSearch('1', searchB.searchId),
        false
    );

    assert.equal(
        managerB.cancelSearch('1', searchA.searchId),
        false
    );

    assert.strictEqual(
        managerA.getQueuedPlayer('1'),
        searchA
    );

    assert.strictEqual(
        managerB.getQueuedPlayer('1'),
        searchB
    );

    assert.equal(
        managerA.cancelSearch('1', searchA.searchId),
        true
    );

    assert.equal(
        managerA.getQueueSize(),
        0
    );

    assert.equal(
        managerB.getQueueSize(),
        1
    );

    console.log(
        'TEST 151 SUPERATO - Isolamento identificativi tra istanze'
    );

});

test('Ciclo completo matchmaking con richieste obsolete multiple', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const searchA1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const searchA2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const search3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA1.searchId),
        true
    );

    const searchB1 = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.equal(
        matchmakingManager.cancelSearch('2', searchA2.searchId),
        true
    );

    const searchB2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    const search4 = matchmakingManager.joinQueue(
        createPlayer('4')
    );

    assert.deepEqual(
        Array.from(matchmakingManager.queue.keys()),
        ['3', '1', '2', '4']
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchA1.searchId),
        false
    );

    assert.equal(
        matchmakingManager.cancelSearch('2', searchA2.searchId),
        false
    );

    assert.equal(
        matchmakingManager.cancelSearch('3', searchB1.searchId),
        false
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        4
    );

    const sessionA = matchmakingManager.tryMatch();

    assert.notEqual(sessionA, null);

    assert.deepEqual(
        sessionA.battle.players.map(player => player.userId),
        ['3', '1']
    );

    assert.equal(
        matchmakingManager.cancelSearch('3', search3.searchId),
        false
    );

    assert.equal(
        matchmakingManager.cancelSearch('1', searchB1.searchId),
        false
    );

    assert.equal(
        matchmakingManager.cancelSearch('2', searchA2.searchId),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        searchB2
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('4'),
        search4
    );

    const sessionB = matchmakingManager.tryMatch();

    assert.notEqual(sessionB, null);

    assert.deepEqual(
        sessionB.battle.players.map(player => player.userId),
        ['2', '4']
    );

    assert.notEqual(
        sessionA.battle.id,
        sessionB.battle.id
    );

    assert.equal(
        matchmakingManager.tryMatch(),
        null
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    assert.equal(
        battleManager.getBattleCount(),
        2
    );

    assert.equal(
        battleManager.getPlayerCount(),
        4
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
        'TEST 152 SUPERATO - Ciclo completo con richieste obsolete'
    );

});



test('Registrazione ascoltatore battleCreated', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    assert.equal(
        battleManager.events.listenerCount('battleCreated'),
        1
    );

    assert.strictEqual(
        battleManager.events.listeners('battleCreated')[0],
        matchmakingManager.battleCreatedListener
    );

    console.log(
        'TEST 153 SUPERATO - Ascoltatore registrato'
    );

});

test('Rimozione immediata dei partecipanti dalla coda', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    const player2 = matchmakingManager.joinQueue(
        createPlayer('2')
    );

    matchmakingManager.joinQueue(createPlayer('3'));

    const player4 = matchmakingManager.joinQueue(
        createPlayer('4')
    );

    battleManager.createBattle(
        createPlayer('1'),
        createPlayer('3')
    );

    assert.deepEqual(
        Array.from(matchmakingManager.queue.keys()),
        ['2', '4']
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('2'),
        player2
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('4'),
        player4
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        2
    );

    console.log(
        'TEST 154 SUPERATO - Partecipanti rimossi immediatamente'
    );

});

test('Prevenzione delle ricerche sopravvissute', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    const oldSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    const session = battleManager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        0
    );

    battleManager.cancelBattle(session.battle.id);

    battleManager.removeBattle(session.battle.id);

    assert.equal(
        battleManager.isPlayerInBattle('1'),
        false
    );

    assert.equal(
        matchmakingManager.isPlayerInQueue('1'),
        false
    );

    assert.equal(
        matchmakingManager.tryMatch(),
        null
    );

    const newSearch = matchmakingManager.joinQueue(
        createPlayer('1')
    );

    assert.notEqual(
        oldSearch.searchId,
        newSearch.searchId
    );

    assert.equal(
        matchmakingManager.cancelSearch(
            '1',
            oldSearch.searchId
        ),
        false
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('1'),
        newSearch
    );

    console.log(
        'TEST 155 SUPERATO - Ricerche sopravvissute impedite'
    );

});

test('Conservazione ricerca dopo creazione battaglia fallita', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    battleManager.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    assert.throws(

        () => battleManager.createBattle(
            createPlayer('1'),
            createPlayer('3')
        ),

        /Il giocatore è già impegnato in una battaglia/

    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 156 SUPERATO - Ricerca conservata dopo errore'
    );

});

test('Compatibilità matchmaking con evento battleCreated', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const player3 = matchmakingManager.joinQueue(
        createPlayer('3')
    );

    const session = matchmakingManager.tryMatch();

    assert.notEqual(session, null);

    assert.deepEqual(
        session.battle.players.map(player => player.userId),
        ['1', '2']
    );

    assert.equal(
        matchmakingManager.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManager.getQueuedPlayer('3'),
        player3
    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(
        battleManager.getBattleCount(),
        1
    );

    console.log(
        'TEST 157 SUPERATO - Matchmaking compatibile con eventi'
    );

});

test('Isolamento eventi tra MatchmakingManager', () => {

    const battleManagerA = new BattleManager();

    const battleManagerB = new BattleManager();

    const matchmakingManagerA = new MatchmakingManager(
        battleManagerA
    );

    const matchmakingManagerB = new MatchmakingManager(
        battleManagerB
    );

    matchmakingManagerA.joinQueue(createPlayer('1'));

    const searchB = matchmakingManagerB.joinQueue(
        createPlayer('1')
    );

    battleManagerA.createBattle(
        createPlayer('1'),
        createPlayer('2')
    );

    assert.equal(
        matchmakingManagerA.getQueueSize(),
        0
    );

    assert.equal(
        matchmakingManagerB.getQueueSize(),
        1
    );

    assert.strictEqual(
        matchmakingManagerB.getQueuedPlayer('1'),
        searchB
    );

    console.log(
        'TEST 158 SUPERATO - Isolamento eventi garantito'
    );

});

test('Dismissione del MatchmakingManager', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.dispose();

    assert.equal(matchmakingManager.disposed, true);

    assert.equal(matchmakingManager.getQueueSize(), 0);

    assert.equal(
        battleManager.events.listenerCount('battleCreated'),
        0
    );

    assert.throws(
        () => matchmakingManager.joinQueue(createPlayer('2')),
        /MatchmakingManager dismesso/
    );

    assert.throws(
        () => matchmakingManager.tryMatch(),
        /MatchmakingManager dismesso/
    );

    console.log('TEST 159 SUPERATO - Manager dismesso');

});

test('Dismissione ripetuta senza interferire con altri manager', () => {

    const battleManager = new BattleManager();

    const managerA = new MatchmakingManager(battleManager);

    const managerB = new MatchmakingManager(battleManager);

    managerA.joinQueue(createPlayer('1'));

    managerB.joinQueue(createPlayer('2'));

    managerA.dispose();

    managerA.dispose();

    assert.equal(managerA.getQueueSize(), 0);

    assert.equal(managerB.getQueueSize(), 1);

    assert.equal(managerB.disposed, false);

    assert.equal(
        battleManager.events.listenerCount('battleCreated'),
        1
    );

    battleManager.createBattle(
        createPlayer('2'),
        createPlayer('3')
    );

    assert.equal(managerB.getQueueSize(), 0);

    console.log('TEST 160 SUPERATO - Dismissione isolata');

});

test('Dismissione matchmaking senza alterare le battaglie', () => {

    const battleManager = new BattleManager();

    const matchmakingManager = new MatchmakingManager(
        battleManager
    );

    matchmakingManager.joinQueue(createPlayer('1'));

    matchmakingManager.joinQueue(createPlayer('2'));

    const session = matchmakingManager.tryMatch();

    matchmakingManager.joinQueue(createPlayer('3'));

    matchmakingManager.dispose();

    assert.equal(matchmakingManager.getQueueSize(), 0);

    assert.equal(battleManager.getBattleCount(), 1);

    assert.strictEqual(
        battleManager.getBattle(session.battle.id),
        session
    );

    assert.equal(
        session.battle.state,
        BattleState.WAITING_FOR_DEPOSITS
    );

    assert.equal(battleManager.isPlayerInBattle('1'), true);

    assert.equal(battleManager.isPlayerInBattle('2'), true);

    console.log('TEST 161 SUPERATO - Battaglia conservata');

});