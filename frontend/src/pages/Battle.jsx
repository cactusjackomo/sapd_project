import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './BattleAbbandona.css';
import { useAuth } from '../context/AuthContext.jsx';
import { socket } from '../socket.js';
import { claimBattleRewards, depositCardForBattle } from '../utils/battleEscrowClient.js';
import { invalidateCollectionCache } from '../services/collectionCache.js';
import CoinToss from '../components/cards/CoinToss.jsx';
import BattleResult from '../components/BattleResult.jsx';
import './Battle.css';

const MOTIVI = {
    KNOCKOUT: 'carta sconfitta',
    SURRENDER: 'resa',
    TIMEOUT: 'troppi turni saltati',
    DISCONNECTION: 'disconnessione',
    DEPOSIT_CANCELLED: 'depositi non completati',
    DOUBLE_DISCONNECTION: 'entrambi i giocatori disconnessi'
};

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '');
const GATEWAY =
    import.meta.env.VITE_PINATA_GATEWAY ||
    'https://crimson-academic-cockroach-686.mypinata.cloud/ipfs/';

function extractTokenId(card, playerTokenId) {
    const raw =
        card?.tokenId ??
        card?.nftTokenId ??
        card?.token_id ??
        card?.nftId ??
        card?.nft?.tokenId ??
        playerTokenId;

    if (raw === undefined || raw === null) return null;
    const normalized = String(raw).trim();
    if (normalized === '' || normalized === 'undefined' || normalized === 'null') {
        return null;
    }
    return normalized;
}

export default function Battle() {
    const { battleId } = useParams();
    const navigate = useNavigate();

    const [stato, setStato] = useState(null);
    const [log, setLog] = useState([]);
    const [risultato, setRisultato] = useState(null);
    const [mostraCoinToss, setMostraCoinToss] = useState(false);
    const [errore, setErrore] = useState('');
    const [scadenza, setScadenza] = useState(null);
    const [secondi, setSecondi] = useState(null);
    const [confermaResa, setConfermaResa] = useState(false);
    const [depositoInCorso, setDepositoInCorso] = useState(false);
    const [depositoCompletato, setDepositoCompletato] = useState(false);
    const [claimData, setClaimData] = useState(null);
    const [claiming, setClaiming] = useState(false);
    const [claimTxHash, setClaimTxHash] = useState('');
    const { authFetch, user } = useAuth();
    const [catalogo, setCatalogo] = useState([]);

    const depositoLockRef = useRef(false);
    const coinTossTimerRef = useRef(null);

    const hoAbbandonato = useRef(false);

    const applica = useCallback((nuovo) => {
        setStato(nuovo);
        if (nuovo?.you?.deposited) {
            setDepositoCompletato(true);
        }
        if (nuovo?.state === 'IN_PROGRESS' && typeof nuovo.remainingMs === 'number' && nuovo.remainingMs > 0) {
            setScadenza(Date.now() + nuovo.remainingMs);
        } else {
            setScadenza(null);
            setSecondi(nuovo?.state === 'IN_PROGRESS' ? 0 : null);
        }
    }, []);

    const aggiungiLog = useCallback((testo) => {
        setLog((precedente) => [...precedente, testo].slice(-20));
    }, []);

    useEffect(() => {
        const nomeDi = (snap, userId) => (snap.you.userId === userId ? snap.you : snap.opponent).username;

        const onCoinToss = (dati) => {
            applica(dati.snapshot);
            setMostraCoinToss(true);
            clearTimeout(coinTossTimerRef.current);
            coinTossTimerRef.current = setTimeout(() => {
                setMostraCoinToss(false);
            }, 3500);
        };
        const onStarted = (dati) => {
            aggiungiLog('La battaglia ha inizio!');
            applica(dati.snapshot);
        };
        const onUpdate = (dati) => {
            if (dati.type === 'MOVE') {
                const chi = nomeDi(dati.snapshot, dati.attackerId);
                const azione = dati.action;
                aggiungiLog(
                    azione.type === 'DAMAGE'
                        ? `${chi} usa ${azione.move} (-${azione.hpLost} HP)`
                        : `${chi} usa ${azione.move}`
                );
            }
            if (dati.type === 'DEPOSIT') {
                aggiungiLog(`${nomeDi(dati.snapshot, dati.playerId)} ha depositato la carta`);
            }
            if (dati.type === 'TIMEOUT') {
                aggiungiLog(`${nomeDi(dati.snapshot, dati.playerId)} ha perso il turno`);
            }
            applica(dati.snapshot);
        };
        const onPaused = (dati) => {
            aggiungiLog("L'avversario si è disconnesso: attendo il suo rientro");
            applica(dati.snapshot);
        };
        const onResumed = (dati) => {
            aggiungiLog('La battaglia riprende');
            applica(dati.snapshot);
        };
        const onFinished = (dati) => {
            clearTimeout(coinTossTimerRef.current);
            setMostraCoinToss(false);
            invalidateCollectionCache(user?.walletAddress);
            // partita annullata: si torna subito al menu
            if (dati.result?.state === 'CANCELLED') {
                navigate('/recupero', { replace: true, state: { hoAbbandonato: hoAbbandonato.current } });
                return;
            }
            setRisultato(dati.result);
        };
        const onSettled = (payload) => {
            if (payload?.txHash) {
                setClaimTxHash(payload.txHash);
                aggiungiLog(`Settlement automatico completato: ${payload.txHash}`);
            }
            invalidateCollectionCache(user?.walletAddress);
        };
        const onClaimReady = (payload) => {
            setClaimData(payload);
            aggiungiLog('Esito firmato dal server: puoi reclamare gli NFT su MetaMask.');
        };

        const entra = () => {
            socket.emit('battle:join', { battleId }, (rispostaJoin) => {
                if (!rispostaJoin?.ok) {
                    // il server non ha più la partita (riavvio o già chiusa)
                    if (rispostaJoin?.message === 'Battaglia non trovata') {
                        invalidateCollectionCache(user?.walletAddress);
                        navigate('/home', { replace: true });
                        return;
                    }
                    setErrore(rispostaJoin?.message || 'Impossibile entrare nella battaglia');
                    return;
                }
                applica(rispostaJoin.snapshot);
            });
        };

        socket.on('battle:coinToss', onCoinToss);
        socket.on('battle:started', onStarted);
        socket.on('battle:update', onUpdate);
        socket.on('battle:paused', onPaused);
        socket.on('battle:resumed', onResumed);
        socket.on('battle:finished', onFinished);
        socket.on('battle:settled', onSettled);
        socket.on('battle:claimReady', onClaimReady);
        socket.on('connect', entra);
        entra();

        return () => {
            clearTimeout(coinTossTimerRef.current);
            socket.off('battle:coinToss', onCoinToss);
            socket.off('battle:started', onStarted);
            socket.off('battle:update', onUpdate);
            socket.off('battle:paused', onPaused);
            socket.off('battle:resumed', onResumed);
            socket.off('battle:finished', onFinished);
            socket.off('battle:settled', onSettled);
            socket.off('battle:claimReady', onClaimReady);
            socket.off('connect', entra);
            socket.emit('battle:leave', { battleId });
        };
    }, [battleId, applica, aggiungiLog, user?.walletAddress, navigate]);

    // Dopo un abbandono il risultato resta visibile per poco, poi si torna al menu
    useEffect(() => {
        if (!['SURRENDER', 'DISCONNECTION'].includes(risultato?.reason)) return;
        const timer = setTimeout(() => navigate('/home', { replace: true }), 8000);
        return () => clearTimeout(timer);
    }, [risultato, navigate]);

    useEffect(() => {
        if (scadenza === null) return;
        const aggiorna = () => setSecondi(Math.max(0, Math.ceil((scadenza - Date.now()) / 1000)));
        aggiorna();
        const id = setInterval(aggiorna, 250);
        return () => clearInterval(id);
    }, [scadenza]);

    const tornaAlMenu = () => {
        const wallet = stato?.you?.walletAddress || user?.walletAddress;
        if (risultato?.state !== 'CANCELLED') {
            invalidateCollectionCache(wallet);
        }
        navigate('/home', { replace: true });
    };

    const depositaEConferma = async () => {
        if (!stato || stato.state !== 'WAITING_FOR_DEPOSITS') return;
        if (depositoLockRef.current || depositoInCorso || depositoCompletato || stato.you?.deposited) return;

        depositoLockRef.current = true;
        setErrore('');
        setDepositoInCorso(true);
        try {
            const tokenId = extractTokenId(stato.you?.card, stato.you?.tokenId);
            const role = stato.role || (stato.isPlayer1 ? 'player1' : 'player2');
            const opponentWallet = stato.opponent?.walletAddress;

            if (tokenId === null) {
                throw new Error('tokenId mancante sulla carta: deposito on-chain saltato');
            }

            const txInfo = await depositCardForBattle({
                matchId: stato.matchIdOnChain || battleId,
                tokenId,
                role,
                opponentWallet,
                opponentTokenId: stato.opponent?.tokenId
            });
            console.log('DEPOSIT TX CONFIRMED:', txInfo);

            await new Promise((resolve, reject) => {
                socket.emit('battle:ready', { battleId }, (rispostaReady) => {
                    if (rispostaReady?.ok) {
                        applica(rispostaReady.snapshot);
                        resolve();
                    } else {
                        reject(new Error(rispostaReady?.message || 'Impossibile confermare il deposito'));
                    }
                });
            });

            setDepositoCompletato(true);
        } catch (err) {
            console.error('DEPOSIT ERROR:', err);
            setErrore(err.message || 'Errore durante il deposito su MetaMask');
        } finally {
            // la carta depositata non è più nel wallet: la collezione va riletta
            invalidateCollectionCache(user?.walletAddress);
            setDepositoInCorso(false);
            depositoLockRef.current = false;
        }
    };

    const reclamaNft = async () => {
        if (!claimData) return;
        setErrore('');
        setClaiming(true);
        try {
            const res = await claimBattleRewards(claimData);
            setClaimTxHash(res.txHash);
            setClaimData(null);
            invalidateCollectionCache(stato?.you?.walletAddress || user?.walletAddress);
        } catch (err) {
            setErrore(err.message || 'Errore durante il claim su MetaMask');
        } finally {
            setClaiming(false);
        }
    };

    const usaMossa = (mossa) => {
        setErrore('');
        socket.emit(
            'battle:move',
            { battleId, moveId: mossa.id, turnNumber: stato.turnNumber },
            (risposta) => {
                if (!risposta?.ok) setErrore(risposta?.message || 'Mossa non valida');
            }
        );
    };

    const arrenditi = () => {
        setConfermaResa(false);
        socket.emit('battle:surrender', { battleId }, (risposta) => {
            if (!risposta?.ok) setErrore(risposta?.message || 'Impossibile arrendersi');
        });
    };

    useEffect(() => {
        let active = true;
        authFetch(`${API_URL}/api/cards`)
            .then((res) => (res.ok ? res.json() : Promise.reject()))
            .then((data) => {
                if (active) setCatalogo(data.cards || []);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [authFetch]);

    if (!stato) {
        return (
            <div className="battle-container battle-messaggio">
                <p>{errore || 'Connessione alla battaglia...'}</p>
                {errore && <button onClick={tornaAlMenu}>Torna al menu</button>}
            </div>
        );
    }

    const { you, opponent } = stato;
    const urlCarta = (carta) => {
        const immagine =
            carta?.immagine || catalogo.find((c) => c.nome === carta?.nome)?.immagine;

        return immagine?.replace(
            /^ipfs:\/\/(ipfs\/)?/,
            `${GATEWAY.replace(/\/$/, '')}/`
        );
    };

    if (risultato) {
        return (
            <BattleResult
                risultato={risultato}
                urlCarta={urlCarta}
                onClose={tornaAlMenu}
            />
        );
    }

    const miaImmagine = urlCarta(you.card);
    const immagineAvversario = urlCarta(opponent.card);
    const mioTurno = stato.state === 'IN_PROGRESS' && stato.currentPlayerId === you.userId;
    const isWinner =
        risultato && risultato.state !== 'CANCELLED' && risultato.winner?.userId === you.userId;

    let testoStato = '';
    const attendePlayer1 = stato.role === 'player2' && !opponent.deposited;
    if (stato.state === 'WAITING_FOR_DEPOSITS') {
        if (attendePlayer1) testoStato = `Attendi il deposito di ${opponent.username}...`;
        else if (you.deposited) testoStato = `Deposito fatto: attendi ${opponent.username}...`;
        else if (opponent.deposited) testoStato = `${opponent.username} ha depositato: ora tocca a te!`;
        else testoStato = 'Deposita la carta e conferma per iniziare...';
    }
    if (stato.state === 'IN_PROGRESS') {
        testoStato = mioTurno ? 'Tocca a te!' : `Tocca a ${opponent.username}`;
        if (secondi !== null) testoStato += ` (${secondi}s)`;
    }
    if (stato.state === 'PAUSED') testoStato = "L'avversario si è disconnesso: attendo il rientro";

    const giaDepositato = depositoCompletato || Boolean(you?.deposited);

    return (
        <div className="battle-container">
            {mostraCoinToss && stato.coinResult && <CoinToss snapshot={stato} />}

            {stato.state === 'WAITING_FOR_DEPOSITS' && (
                <button
                    type="button"
                    className="battle-abbandona"
                    disabled={depositoInCorso}
                    onClick={() => {
                        hoAbbandonato.current = true;
                        socket.emit('matchmaking:cancel');
                    }}
                >
                    Abbandona
                </button>
            )}

            <div className="battle-status">{testoStato}</div>

            {stato.state === 'WAITING_FOR_DEPOSITS' && (
                <div className="battle-deposit-box">
                    <button
                        onClick={depositaEConferma}
                        disabled={depositoInCorso || giaDepositato || attendePlayer1}
                    >
                        {depositoInCorso
                            ? 'Approva e deposita su MetaMask...'
                            : giaDepositato
                                ? 'Deposito confermato'
                                : 'Deposita NFT e pronto'}
                    </button>
                </div>
            )}

            <div className="fighter-zone enemy">
                <p className="fighter-owner">{opponent.username}</p>
                <progress value={opponent.card.hp} max={opponent.card.maxHp} />
                <span>{opponent.card.hp} / {opponent.card.maxHp} HP</span>
                {immagineAvversario && (
                    <img className="battle-carta" src={immagineAvversario} alt={opponent.card.nome} />
                )}
            </div>

            <div className="fighter-zone player">
                <p className="fighter-owner">{you.username}</p>
                <progress value={you.card.hp} max={you.card.maxHp} />
                <span>{you.card.hp} / {you.card.maxHp} HP</span>

                {miaImmagine && (
                    <img className="battle-carta" src={miaImmagine} alt={you.card.nome} />
                )}

                <div className="moves-panel">
                    {you.card.mosse.map((mossa) => {
                        const isComune = mossa.categoria === 'Comune';
                        const esaurita = isComune && you.card.mossaComuneEsaurita;
                        const bloccata = isComune && you.card.mossaComuneBloccata;
                        const utilizziRimanenti = you.card.mossaComuneUtilizziRimanenti;
                        const utilizziMassimi = you.card.mossaComuneUtilizziMassimi;

                        return (
                            <button
                                key={mossa.id}
                                onClick={() => usaMossa(mossa)}
                                disabled={!mioTurno || esaurita || bloccata}
                            >
                                {mossa.nome}
                                {mossa.danno ? ` (${mossa.danno} DMG)` : ''}
                                {isComune && utilizziMassimi != null
                                    ? ` (${utilizziRimanenti}/${utilizziMassimi})`
                                    : ''}
                                {esaurita ? ' - Esaurita' : bloccata ? ' - Bloccata' : ''}
                            </button>
                        );
                    })}
                </div>

                {stato.state === 'IN_PROGRESS' && !confermaResa && (
                    <button className="battle-resa" onClick={() => setConfermaResa(true)}>Arrenditi</button>
                )}
                {confermaResa && (
                    <div className="battle-resa-conferma">
                        <span>Ti arrendi davvero?</span>
                        <button onClick={arrenditi}>Sì</button>
                        <button onClick={() => setConfermaResa(false)}>No</button>
                    </div>
                )}
            </div>

            <div className="battle-log">
                {errore && <p className="battle-errore">{errore}</p>}
                {log.slice(-4).map((riga, i) => <p key={i}>{riga}</p>)}
            </div>

            {isWinner && claimData && (
                <div className="battle-claim-box">
                    <button onClick={reclamaNft} disabled={claiming}>
                        {claiming ? 'Claim su MetaMask...' : 'Reclama NFT'}
                    </button>
                </div>
            )}

            {claimTxHash && (
                <p className="battle-tx">Tx claim: {claimTxHash}</p>
            )}
        </div>
    );
}
