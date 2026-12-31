import { battleManager } from '../battle/instances.js';
import { BattleState } from '../battle/BattleState.js';
import * as escrow from '../services/escrowService.js';

const SCADENZA_DEPOSITI_MS = 10 * 60 * 1000;
const RIENTRO_DEPOSITI_MS = 10 * 1000;
const stanza = (battleId) => `battle:${battleId}`;
const inChiusura = new Set();
const codeBattaglia = new Map();

function conLockBattaglia(battleId, operazione) {
    const precedente = codeBattaglia.get(battleId) ?? Promise.resolve();
    const esecuzione = precedente.then(operazione, operazione);
    const pulizia = esecuzione.finally(() => {
        if (codeBattaglia.get(battleId) === pulizia) {
            codeBattaglia.delete(battleId);
        }
    });
    codeBattaglia.set(battleId, pulizia);
    return esecuzione;
}

const messaggio = (errore) => {
    if (!errore) return 'Errore del server';
    if (
        errore instanceof TypeError ||
        errore instanceof ReferenceError ||
        errore instanceof RangeError
    ) {
        return 'Errore del server';
    }
    return errore.message ?? String(errore);
};

function estraiTokenId(carta, giocatore) {
    const grezzo =
        carta?.tokenId ??
        carta?.nftTokenId ??
        carta?.token_id ??
        carta?.nftId ??
        giocatore?.tokenId ??
        null;

    if (grezzo === undefined || grezzo === null) return null;
    const normalizzato = String(grezzo).trim();
    if (normalizzato === '' || normalizzato === 'undefined' || normalizzato === 'null') {
        return null;
    }
    return normalizzato;
}

function estraiWallet(giocatore) {
    return giocatore?.walletAddress ?? giocatore?.wallet ?? '';
}

function risolviVincitoreConWallet(battle, risultatoFinale) {
    const rawWinner = battle?.winner ?? risultatoFinale?.winner;
    const winnerId = rawWinner?.userId ?? rawWinner?.id ?? battle?.winnerId;
    const playerMatch = winnerId != null
        ? battle.players.find((p) => String(p.userId) === String(winnerId))
        : null;

    const walletAddress =
        rawWinner?.walletAddress ??
        rawWinner?.wallet ??
        playerMatch?.walletAddress ??
        playerMatch?.wallet ??
        null;

    if (!rawWinner && !playerMatch) return null;

    return {
        ...(playerMatch ?? {}),
        ...(rawWinner ?? {}),
        walletAddress
    };
}

// ---------- Dati che il browser può vedere ----------

function cartaPubblica(carta, giocatore, conMosse) {
    const dati = {
        nome: carta.nome,
        tipo: carta.tipo,
        hp: carta.hp,
        maxHp: carta.maxHp,
        immagine: carta.immagine,
        tokenId: estraiTokenId(carta, giocatore),
        mossaComuneBloccata: carta.commonMoveBlockedTurns > 0
    };

    if (conMosse) {
        dati.mossaComuneUtilizziMassimi = carta.getCommonMoveMaxUses();
        dati.mossaComuneUtilizziRimanenti = carta.getCommonMoveRemainingUses();
        dati.mossaComuneEsaurita = carta.isCommonMoveExhausted();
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

    const isPlayer1 = battle.players[0]?.userId === userId;
    let matchIdOnChain = null;
    try {
        matchIdOnChain = escrow.toMatchIdBytes32(battle);
    } catch {
        matchIdOnChain = null;
    }

    return {
        battleId: battle.id,
        matchIdOnChain,
        role: isPlayer1 ? 'player1' : 'player2',
        isPlayer1,
        state: battle.state,
        turnNumber: battle.turnNumber,
        currentPlayerId: battle.currentPlayerId,
        firstPlayerId: battle.firstPlayerId,
        coinResult: battle.coinResult,
        coinTossStartedAt: battle.coinTossStartedAt,
        remainingMs: inCorso ? sessione.getRemainingTime() : null,
        opponentReconnectionMs: rientroAttivo
            ? sessione.reconnectionManager.getRemainingTime(avversario.userId)
            : null,
        you: {
            userId: tu.userId,
            username: tu.username,
            coinSide: tu.coinSide,
            walletAddress: estraiWallet(tu),
            tokenId: estraiTokenId(tu.card, tu),
            deposited: Boolean(tu.deposited),
            connected: tu.connected,
            card: cartaPubblica(tu.card, tu, true)
        },
        opponent: {
            userId: avversario.userId,
            username: avversario.username,
            coinSide: avversario.coinSide,
            walletAddress: estraiWallet(avversario),
            tokenId: estraiTokenId(avversario.card, avversario),
            deposited: Boolean(avversario.deposited),
            connected: avversario.connected,
            card: cartaPubblica(avversario.card, avversario, false)
        }
    };
}

function risultatoPubblico(risultato) {
    if (risultato.state === BattleState.CANCELLED) {
        return { battleId: risultato.battleId, state: risultato.state, reason: risultato.reason };
    }
    const giocatore = (g) => ({
        userId: g.userId,
        username: g.username,
        tokenId: g.tokenId ?? null,
        card: { nome: g.card.nome, immagine: g.card.immagine, hp: g.card.hp, maxHp: g.card.maxHp }
    });
    return {
        battleId: risultato.battleId,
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

async function concludi(io, sessione) {
    const { battle } = sessione;
    if (inChiusura.has(battle.id)) return;
    inChiusura.add(battle.id);

    let completata = false;
    try {
        const risultatoFinale = battle.getFinalResult();

        io.in(stanza(battle.id)).emit('battle:finished', {
            result: risultatoPubblico(risultatoFinale)
        });

        if (battle.state === BattleState.CANCELLED) {
            const esitoRimborso = await escrow.refund(battle);
            for (const giocatore of battle.players) {
                if (giocatore.deposited) battleManager.confirmRefund(battle.id, giocatore.userId);
            }
            if (esitoRimborso?.mode === 'manual_cancel_required' && battle.players[0]?.userId) {
                io.to(`user:${battle.players[0].userId}`).emit('battle:cancelRequired', esitoRimborso);
            }
        } else {
            const winnerConWallet = risolviVincitoreConWallet(battle, risultatoFinale);
            const battlePerFirma = {
                ...battle,
                winnerId: winnerConWallet?.userId ?? battle.winnerId,
                winner: winnerConWallet
            };

            const claimPayload = await escrow.settle(battlePerFirma);
            battleManager.confirmSettlement(battle.id);

            const winnerId = winnerConWallet?.userId ?? risultatoFinale?.winner?.userId;
            if (claimPayload && winnerId) {
                if (claimPayload.settledOnChain) {
                    io.in(stanza(battle.id)).emit('battle:settled', claimPayload);
                } else {
                    io.to(`user:${winnerId}`).emit('battle:claimReady', claimPayload);
                }
            }
        }

        battleManager.removeBattle(battle.id);
        completata = true;
    } catch (error) {
        console.error('Chiusura battaglia non completata:', battle.id, error.message);
    } finally {
        inChiusura.delete(battle.id);
        if (completata) {
            io.in(stanza(battle.id)).socketsLeave(stanza(battle.id));
        }
    }
}

// Annulla una battaglia ancora in attesa dei depositi
export function annullaAttesaDepositi(io, userId) {
    const sessione = battleManager.getBattleByPlayer(userId);
    if (!sessione || sessione.battle.state !== BattleState.WAITING_FOR_DEPOSITS) return;

    conLockBattaglia(sessione.battle.id, async () => {
        const corrente = battleManager.getBattle(sessione.battle.id);
        if (!corrente || corrente.battle.state !== BattleState.WAITING_FOR_DEPOSITS) return;
        try {
            battleManager.cancelBattle(corrente.battle.id);
        } catch (error) {
            console.error('Impossibile annullare la battaglia:', error.message);
            return;
        }
        await concludi(io, corrente);
    });
}

// Conta la pagina della battaglia, non solo la connessione: si può essere online ma altrove
function annullaSeNonRientra(io, sessione, userId) {
    setTimeout(async () => {
        const presenti = await io.in(stanza(sessione.battle.id)).fetchSockets();
        const rientrato = presenti.some((s) => s.data.userId === userId);
        if (!rientrato && battleManager.getBattleByPlayer(userId) === sessione) {
            annullaAttesaDepositi(io, userId);
        }
    }, RIENTRO_DEPOSITI_MS).unref();
}

// Da chiamare una volta per ogni battaglia creata: ascolta i timer e controlla i depositi
export function registerBattleSession(io, sessione) {
    const id = sessione.battle.id;

    sessione.onEvent = (tipo, dati) => {
        if (tipo === 'battleStarted') {
            inviaAdAmbi(io, sessione, 'battle:started');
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
            concludi(io, sessione);
        }
    };

    const timer = setTimeout(() => {
        conLockBattaglia(id, async () => {
            const corrente = battleManager.getBattle(id);
            if (corrente?.battle.state !== BattleState.WAITING_FOR_DEPOSITS) return;
            try {
                battleManager.cancelBattle(id);
            } catch (error) {
                console.error('Impossibile annullare la battaglia:', error.message);
                return;
            }
            await concludi(io, corrente);
        });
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
            console.error('Errore battaglia:', errore?.message ?? errore);
            rispondi({ ok: false, message: messaggio(errore) });
        });
}

export function registerBattleHandlers(io, socket) {
    const { userId } = socket.data;

    // Il giocatore ha lasciato la pagina della battaglia restando nel sito
    socket.on('battle:leave', (payload) => {
        const sessione = battleManager.getBattleByPlayer(userId);
        if (!sessione || sessione.battle.id !== payload?.battleId) return;
        if (sessione.battle.state !== BattleState.WAITING_FOR_DEPOSITS) return;
        socket.leave(stanza(sessione.battle.id));
        annullaSeNonRientra(io, sessione, userId);
    });

    socket.on('battle:join', (payload, ack) => esegui(ack, async () => {
        const sessione = battleManager.requireBattle(payload?.battleId);
        const { battle } = sessione;
        const giocatore = battle.getPlayer(userId);
        socket.join(stanza(battle.id));

        if (battle.state === BattleState.PAUSED && !giocatore.connected) {
            try {
                const esito = battleManager.reconnectPlayer(battle.id, userId);
                if (esito?.resumed) inviaAdAmbi(io, sessione, 'battle:resumed');
            } catch (error) {
                if (battle.isConcluded()) await concludi(io, sessione);
                throw error;
            }
        }
        return { snapshot: istantanea(sessione, userId) };
    }));

    socket.on('battle:ready', (payload, ack) => esegui(ack, async () => {
        const battleId = payload?.battleId;
        const sessione = battleManager.requireBattle(battleId);

        return conLockBattaglia(sessione.battle.id, async () => {
            const corrente = battleManager.requireBattle(sessione.battle.id);
            const { battle } = corrente;
            const giocatore = battle.getPlayer(userId);

            if (battle.state === BattleState.WAITING_FOR_DEPOSITS && !giocatore.deposited) {
                await escrow.verifyDeposit(battle, giocatore);

                if (battle.state === BattleState.WAITING_FOR_DEPOSITS) {
                    const esito = battleManager.confirmDeposit(battle.id, userId);
                    if (esito.bothDeposited) {
                        battleManager.startBattle(battle.id);
                        corrente.markInitializationCompleted?.();
                        inviaAdAmbi(io, corrente, 'battle:coinToss');
                    } else {
                        inviaAdAmbi(io, corrente, 'battle:update', { type: 'DEPOSIT', playerId: userId });
                    }
                }
            }
            return { snapshot: istantanea(corrente, userId) };
        });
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
        if (risultato.battleResult) await concludi(io, sessione);
        return {};
    }));

    socket.on('battle:surrender', (payload, ack) => esegui(ack, async () => {
        const sessione = battleManager.requireBattle(payload?.battleId);
        battleManager.surrender(sessione.battle.id, userId);
        await concludi(io, sessione);
        return {};
    }));

    socket.on('disconnect', async () => {
        const rimasti = await io.in(`user:${userId}`).fetchSockets();
        if (rimasti.length > 0) return;

        const sessione = battleManager.getBattleByPlayer(userId);
        if (!sessione) return;

        // uscito prima dell'inizio: se non rientra, la partita si annulla
        if (sessione.battle.state === BattleState.WAITING_FOR_DEPOSITS) {
            annullaSeNonRientra(io, sessione, userId);
            return;
        }

        await conLockBattaglia(sessione.battle.id, async () => {
            const corrente = battleManager.getBattle(sessione.battle.id);
            if (!corrente) return;
            const { battle } = corrente;

            if (battle.state !== BattleState.IN_PROGRESS && battle.state !== BattleState.PAUSED) return;

            try {
                const esito = battleManager.disconnectPlayer(battle.id, userId);
                if (battle.isConcluded()) await concludi(io, corrente);
                else if (esito) inviaAdAmbi(io, corrente, 'battle:paused');
            } catch (error) {
                console.error('Errore alla disconnessione:', error.message);
            }
        });
    });
}
