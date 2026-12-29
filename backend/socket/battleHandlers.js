import { battleManager } from '../battle/instances.js';
import { BattleState } from '../battle/BattleState.js';
import * as escrow from '../services/escrowService.js';
import { BattleConfig } from '../constants/BattleConstants.js';

const SCADENZA_DEPOSITI_MS = 60000;
const stanza = (battleId) => `battle:${battleId}`;
const inChiusura = new Set();

const messaggio = (errore) =>
    errore instanceof TypeError ||
    errore instanceof ReferenceError ||
    errore instanceof RangeError
        ? 'Errore del server'
        : errore.message;

// ---------- Dati che il browser può vedere ----------

function cartaPubblica(carta, conMosse) {

    const dati = {
        nome: carta.nome,
        tipo: carta.tipo,
        hp: carta.hp,
        maxHp: carta.maxHp,
        immagine: carta.immagine,

        mossaComuneBloccata:
            carta.commonMoveBlockedTurns > 0
    };

    if (conMosse) {

        dati.mossaComuneUtilizziMassimi =
            carta.getCommonMoveMaxUses();

        dati.mossaComuneUtilizziRimanenti =
            carta.getCommonMoveRemainingUses();

        dati.mossaComuneEsaurita =
            carta.isCommonMoveExhausted();

        dati.mosse = carta.moves.map((mossa) => ({
            id: String(mossa._id),
            nome: mossa.nome,
            descrizione: mossa.descrizione,
            categoria: mossa.categoria,
            tipologia: mossa.tipologia,
            danno: mossa.danno ?? null
        }));
    }

    return dati;
}

// Stato della battaglia visto da un giocatore: le mosse dell'avversario non si vedono
export function istantanea(sessione, userId) {
    const { battle } = sessione;
    const tu = battle.getPlayer(userId);
    const avversario = battle.getOpponent(userId);
    const inCorso = battle.state === BattleState.IN_PROGRESS || battle.state === BattleState.PAUSED;
    const rientroAttivo =
        !avversario.connected && sessione.reconnectionManager.hasActiveTimer(avversario.userId);

    return {
        battleId: battle.id,
        state: battle.state,
        turnNumber: battle.turnNumber,
        currentPlayerId: battle.currentPlayerId,
        firstPlayerId: battle.firstPlayerId,
        coinResult: battle.coinResult,
        coinTossStartedAt: battle.coinTossStartedAt,
        coinTossDurationMs: BattleConfig.COIN_TOSS_DURATION_MS,
        remainingMs: inCorso ? sessione.getRemainingTime() : null,
        initializationCompleted: sessione.initializationCompleted,
        opponentReconnectionMs: rientroAttivo
            ? sessione.reconnectionManager.getRemainingTime(avversario.userId)
            : null,
        you: {
            userId: tu.userId,
            username: tu.username,
            coinSide: battle.players[0].userId === tu.userId ? 'HEADS' : 'TAILS',
            connected: tu.connected,
            card: cartaPubblica(tu.card, true)
        },
        opponent: {
            userId: avversario.userId,
            username: avversario.username,
            coinSide: battle.players[0].userId === avversario.userId ? 'HEADS' : 'TAILS',
            connected: avversario.connected,
            card: cartaPubblica(avversario.card, false)
        }
    };
}

function risultatoPubblico(risultato) {
    if (risultato.state === BattleState.CANCELLED) {
        return { state: risultato.state, reason: risultato.reason };
    }
    const giocatore = (g) => ({
        userId: g.userId,
        username: g.username,
        card: { nome: g.card.nome, immagine: g.card.immagine, hp: g.card.hp, maxHp: g.card.maxHp }
    });
    return {
        state: risultato.state,
        reason: risultato.reason,
        totalTurns: risultato.totalTurns,
        winner: giocatore(risultato.winner),
        loser: giocatore(risultato.loser)
    };
}

function inviaAdAmbi(io, sessione, evento, dati = {}) {
    for (const giocatore of sessione.battle.players) {
        io.to(`user:${giocatore.userId}`).emit(evento, {
            ...dati,
            snapshot: istantanea(sessione, giocatore.userId)
        });
    }
}

// ---------- Chiusura della battaglia ----------

// Comunica il risultato, esegue le operazioni finali (escrow) e libera i giocatori
async function concludi(io, sessione) {
    const { battle } = sessione;
    if (inChiusura.has(battle.id)) return;
    inChiusura.add(battle.id);

    try {
        io.in(stanza(battle.id)).emit('battle:finished', {
            result: risultatoPubblico(battle.getFinalResult())
        });

        if (battle.state === BattleState.CANCELLED) {
            await escrow.refund(battle);
            for (const giocatore of battle.players) {
                if (giocatore.deposited) battleManager.confirmRefund(battle.id, giocatore.userId);
            }
        } else {
            await escrow.settle(battle);
            const risultato = battleManager.confirmSettlement(battle.id);

            io.in(stanza(battle.id)).emit('battle:settled', {
                battleId: battle.id,
                result: risultatoPubblico(risultato),
                simulated: escrow.simulato()
            });
        }

        battleManager.removeBattle(battle.id);
    } catch (error) {
        console.error('Chiusura battaglia non completata:', battle.id, error.message);
        if (battle.state === BattleState.FINISHED) {

            io.in(stanza(battle.id)).emit(
                'battle:settlement-error',
                {
                    battleId: battle.id,
                    message: 'Impossibile confermare il trasferimento della carta.'
                }
            );
        }
    } finally {
        io.in(stanza(battle.id)).socketsLeave(stanza(battle.id));
    }
}

// Annulla una battaglia ancora in attesa dei depositi
export function annullaAttesaDepositi(io, userId) {
    const sessione = battleManager.getBattleByPlayer(userId);
    if (!sessione || sessione.battle.state !== BattleState.WAITING_FOR_DEPOSITS) return;

    try {
        battleManager.cancelBattle(sessione.battle.id);
    } catch (error) {
        console.error('Impossibile annullare la battaglia:', error.message);
        return;
    }
    concludi(io, sessione);
}

async function avviaBattaglia(io, sessione) {

    const { battle } = sessione;

    for (const giocatore of battle.players) {

        const sockets = await io
            .in(`user:${giocatore.userId}`)
            .fetchSockets();

        if (
            battle.state !== BattleState.IN_PROGRESS &&
            battle.state !== BattleState.PAUSED
        ) {
            return;
        }

        if (sockets.length === 0 && giocatore.connected) {
            battleManager.disconnectPlayer(
                battle.id,
                giocatore.userId
            );
        }
    }

    if (battle.isConcluded()) {
        concludi(io, sessione);
        return;
    }

    sessione.initializationCompleted = true;

    if (battle.state === BattleState.PAUSED) {
        inviaAdAmbi(io, sessione, 'battle:paused');
        return;
    }

    inviaAdAmbi(io, sessione, 'battle:started');
}



// Da chiamare una volta per ogni battaglia creata: ascolta i timer e controlla i depositi
export function registerBattleSession(io, sessione) {

    const id = sessione.battle.id;

    sessione.onEvent = (tipo, dati) => {

         if (tipo === 'battleStarted') {
            avviaBattaglia(io, sessione).catch((error) => {
                console.error(
                    'Errore durante l’avvio della battaglia:',
                    error.message
                );
            });

            return;
        }

        if (tipo === 'timeout') {
            try {
                inviaAdAmbi(io, sessione, 'battle:update', {
                    type: 'TIMEOUT',
                    playerId: dati.playerId,
                    remainingTimeouts: dati.remainingTimeouts
                });
            } catch (error) {
                console.error('Errore invio aggiornamento timeout:', id, error.message);
            }
            if (dati.battleResult) concludi(io, sessione);
        }
        if (tipo === 'reconnectionExpired') {
            concludi(io, sessione); // vittoria a tavolino o battaglia annullata
        }
    };

    // se i depositi non arrivano in tempo, la battaglia viene annullata
    const timer = setTimeout(() => {
        const corrente = battleManager.getBattle(id);
        if (corrente?.battle.state !== BattleState.WAITING_FOR_DEPOSITS) return;
        try {
            battleManager.cancelBattle(id);
        } catch (error) {
            console.error('Impossibile annullare la battaglia:', error.message);
            return;
        }
        concludi(io, corrente);
    }, SCADENZA_DEPOSITI_MS);
    timer.unref();
}

// ---------- Eventi del giocatore ----------

function esegui(ack, operazione) {
    const rispondi = typeof ack === 'function' ? ack : () => {};
    Promise.resolve()
        .then(operazione)
        .then((dati) => rispondi({ ok: true, ...dati }))
        .catch((errore) => {
            console.error('Errore battaglia:', errore.message);
            rispondi({ ok: false, message: messaggio(errore) });
        });
}

export function registerBattleHandlers(io, socket) {
    const { userId } = socket.data;

    // Si entra (o si rientra) nella stanza della battaglia e si ottiene lo stato attuale
    socket.on('battle:join', (payload, ack) => esegui(ack, async () => {
        const sessione = battleManager.requireBattle(payload?.battleId);
        const { battle } = sessione;
        const giocatore = battle.getPlayer(userId); // errore se non partecipi
        socket.join(stanza(battle.id));

        if (battle.state === BattleState.PAUSED && !giocatore.connected) {
            try {
                const esito = battleManager.reconnectPlayer(battle.id, userId);
                if (esito?.resumed) inviaAdAmbi(io, sessione, 'battle:resumed');
            } catch (error) {
                if (battle.isConcluded()) concludi(io, sessione);
                throw error;
            }
        }
        return { snapshot: istantanea(sessione, userId) };
    }));

    // "Sono pronto": conferma il deposito della carta; con entrambi pronti la battaglia parte
    socket.on('battle:ready', (payload, ack) => esegui(ack, async () => {
        const sessione = battleManager.requireBattle(payload?.battleId);
        const { battle } = sessione;
        const giocatore = battle.getPlayer(userId);

        if (battle.state === BattleState.WAITING_FOR_DEPOSITS) {
            await escrow.verifyDeposit(battle, giocatore);

            if (battle.state === BattleState.WAITING_FOR_DEPOSITS) {
                const esito = battleManager.confirmDeposit(battle.id, userId);
                if (esito.bothDeposited) {
                    battleManager.startBattle(battle.id);
                    inviaAdAmbi(io, sessione, 'battle:coin-toss');
                }
            }
        }
        return { snapshot: istantanea(sessione, userId) };
    }));

    socket.on('battle:move', (payload, ack) => esegui(ack, async () => {
        const sessione = battleManager.requireBattle(payload?.battleId);
        const risultato = battleManager.executeMove(
            sessione.battle.id,
            userId,
            payload?.moveId,
            payload?.turnNumber
        );

        inviaAdAmbi(io, sessione, 'battle:update', {
            type: 'MOVE',
            attackerId: risultato.attackerId,
            action: risultato.action
        });
        if (risultato.battleResult) concludi(io, sessione);
        return {};
    }));

    socket.on('battle:surrender', (payload, ack) => esegui(ack, async () => {
        const sessione = battleManager.requireBattle(payload?.battleId);
        battleManager.surrender(sessione.battle.id, userId);
        concludi(io, sessione);
        return {};
    }));

    // Chiusa l'ultima scheda: la battaglia in corso si sospende e parte il tempo di riconnessione
    socket.on('disconnect', async () => {
        const rimasti = await io.in(`user:${userId}`).fetchSockets();
        if (rimasti.length > 0) return;

        const sessione = battleManager.getBattleByPlayer(userId);
        if (!sessione) return;
        const { battle } = sessione;

        // durante l'attesa dei depositi decide la scadenza dei 60 secondi
        if (battle.state !== BattleState.IN_PROGRESS && battle.state !== BattleState.PAUSED) return;

        try {
            const esito = battleManager.disconnectPlayer(battle.id, userId);
            if (battle.isConcluded()) concludi(io, sessione);
            else if (esito) inviaAdAmbi(io, sessione, 'battle:paused');
        } catch (error) {
            console.error('Errore alla disconnessione:', error.message);
        }
    });
}