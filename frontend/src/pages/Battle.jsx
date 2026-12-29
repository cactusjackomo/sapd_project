import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import CoinToss from '../components/cards/CoinToss.jsx';
import BattleResult from '../components/BattleResult.jsx';
import { socket } from '../socket.js';
import './Battle.css';


const MOTIVI = {
    KNOCKOUT: 'carta sconfitta',
    SURRENDER: 'resa',
    TIMEOUT: 'troppi turni saltati',
    DISCONNECTION: 'disconnessione',
    DEPOSIT_CANCELLED: 'depositi non completati',
    DOUBLE_DISCONNECTION: 'entrambi i giocatori disconnessi'
};

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const GATEWAY =
    import.meta.env.VITE_PINATA_GATEWAY ||
    'https://crimson-academic-cockroach-686.mypinata.cloud/ipfs/';

export default function Battle() {
    const { battleId } = useParams();
    const navigate = useNavigate();

    const [stato, setStato] = useState(null); // stato della battaglia inviato dal server
    const [log, setLog] = useState([]);
    const [risultato, setRisultato] = useState(null);
    const [settlement, setSettlement] = useState(null);
    const [errore, setErrore] = useState('');
    const [scadenza, setScadenza] = useState(null); // quando scade il turno (orologio del browser)
    const [secondi, setSecondi] = useState(null);
    const [confermaResa, setConfermaResa] = useState(false);
    const { authFetch } = useAuth();
    const [catalogo, setCatalogo] = useState([]);


    const applica = useCallback((nuovo) => {
        setStato(nuovo);
        setScadenza(
            nuovo.initializationCompleted === true &&
            nuovo.state === 'IN_PROGRESS' &&
            nuovo.remainingMs != null
                ? Date.now() + nuovo.remainingMs
                : null
        );
    }, []);

    const aggiungiLog = useCallback((testo) => {
        setLog((precedente) => [...precedente, testo].slice(-20));
    }, []);

    // Entra nella stanza e segnala "pronto"; si ripete se la connessione cade e torna
    useEffect(() => {
        const nomeDi = (snap, userId) => (snap.you.userId === userId ? snap.you : snap.opponent).username;

        const onCoinToss = (dati) => {
            applica(dati.snapshot);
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
            setRisultato(dati.result);
            setSettlement({
                status: 'pending'
            });
        };

        const onSettled = (dati) => {
            if (dati.battleId !== battleId) return;
            setSettlement({
                status: 'completed',
                simulated: dati.simulated
            });
        };

        const onSettlementError = (dati) => {
            if (dati.battleId !== battleId) return;

            setSettlement({
                status: 'error',
                message: dati.message
            });
        };

        const entra = () => {
            socket.emit('battle:join', { battleId }, (rispostaJoin) => {
                if (!rispostaJoin?.ok) {
                    setErrore(rispostaJoin?.message || 'Impossibile entrare nella battaglia');
                    return;
                }
                applica(rispostaJoin.snapshot);

                socket.emit('battle:ready', { battleId }, (rispostaReady) => {
                    if (rispostaReady?.ok) applica(rispostaReady.snapshot);
                    else setErrore(rispostaReady?.message || 'Impossibile iniziare la battaglia');
                });
            });
        };

        socket.on('battle:coin-toss', onCoinToss);
        socket.on('battle:started', onStarted);
        socket.on('battle:update', onUpdate);
        socket.on('battle:paused', onPaused);
        socket.on('battle:resumed', onResumed);
        socket.on('battle:finished', onFinished);
        socket.on('battle:settled', onSettled);
        socket.on('battle:settlement-error',onSettlementError);
        socket.on('connect', entra);
        entra();

        return () => {
            socket.off('battle:coin-toss', onCoinToss);
            socket.off('battle:started', onStarted);
            socket.off('battle:update', onUpdate);
            socket.off('battle:paused', onPaused);
            socket.off('battle:resumed', onResumed);
            socket.off('battle:finished', onFinished);
            socket.off('battle:settled', onSettled);
            socket.off('battle:settlement-error', onSettlementError);
            socket.off('connect', entra);
        };
    }, [battleId, applica, aggiungiLog]);

    // Conto alla rovescia del turno
    useEffect(() => {
        if (scadenza === null) return;
        const aggiorna = () => setSecondi(Math.max(0, Math.ceil((scadenza - Date.now()) / 1000)));
        const id = setInterval(aggiorna, 250);
        return () => clearInterval(id);
    }, [scadenza]);

    const tornaAlMenu = () => navigate('/home', { replace: true });

    const usaMossa = (mossa) => {

    console.log('MOSSA PREMUTA:', mossa);

    console.log('MOSSE DISPONIBILI:', stato.you.card.mosse);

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
        authFetch(`${API_URL}/api/cards`)
            .then((res) => (res.ok ? res.json() : Promise.reject()))
            .then((data) => setCatalogo(data.cards))
            .catch(() => setErrore('Immagine della carta non disponibile'));
    }, [authFetch]);

    if (!stato) {
        return (
            <div className="battle-container battle-messaggio">
                <p>{errore || 'Connessione alla battaglia...'}</p>
                {errore && <button onClick={tornaAlMenu}>Torna al menu</button>}
            </div>
        );
    }

    if (
        !risultato &&
        stato.coinResult &&
        (
            stato.state === 'COIN_TOSS' ||
            stato.initializationCompleted === false
        )
    ) {
        return (
            <CoinToss
                key={battleId}
                snapshot={stato}
            />
        );
    }


    const { you, opponent } = stato;
    const urlCarta = (carta) => {
        const immagine = carta.immagine
            || catalogo.find((c) => c.nome === carta.nome)?.immagine;

        return immagine?.replace(
            /^ipfs:\/\/(ipfs\/)?/,
            `${GATEWAY.replace(/\/$/, '')}/`
        );
    };

    if (risultato) {
        return (
            <BattleResult
                key={battleId}
                risultato={risultato}
                settlement={settlement}
                urlCarta={urlCarta}
                onClose={tornaAlMenu}
            />
        );
    }


    const miaImmagine = urlCarta(you.card);
    const immagineAvversario = urlCarta(opponent.card);
    const mioTurno =
    stato.initializationCompleted === true &&
    stato.state === 'IN_PROGRESS' &&
    stato.currentPlayerId === you.userId;

    let testoStato = '';
    if (stato.state === 'WAITING_FOR_DEPOSITS') testoStato = "In attesa dell'avversario...";
    if (stato.state === 'IN_PROGRESS') {
        testoStato = mioTurno ? 'Tocca a te!' : `Tocca a ${opponent.username}`;
    }
    if (stato.state === 'PAUSED') testoStato = "L'avversario è disconnesso: attendo il rientro";

    return (
        <div className="battle-container">
            <div className={`battle-status ${
                stato.state === 'IN_PROGRESS'
                    ? mioTurno
                        ? 'battle-status--player'
                        : 'battle-status--enemy'
                    : ''
            }`}>

                <p className="battle-status__text">
                    {testoStato}
                </p>

                {stato.state === 'IN_PROGRESS' &&
                    stato.initializationCompleted === true &&
                    scadenza !== null &&
                    secondi !== null && (

                    <>
                        <span className={`battle-status__timer ${
                            secondi <= 5
                                ? 'battle-status__timer--danger'
                                : ''
                        }`}>
                            {String(Math.floor(secondi / 60)).padStart(2, '0')}:
                            {String(secondi % 60).padStart(2, '0')}
                        </span>

                        <div className="battle-status__track">
                            <div
                                className={`battle-status__fill ${
                                    secondi <= 5
                                        ? 'battle-status__fill--danger'
                                        : ''
                                }`}
                                style={{
                                    width: `${Math.min(100, Math.max(0, secondi / 30 * 100))}%`
                                }}
                            />
                        </div>
                    </>
                )}

            </div>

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

                        const esaurita =
                            isComune && you.card.mossaComuneEsaurita;

                        const bloccata =
                            isComune && you.card.mossaComuneBloccata;

                        const utilizziRimanenti =
                            you.card.mossaComuneUtilizziRimanenti;

                        const utilizziMassimi =
                            you.card.mossaComuneUtilizziMassimi;

                        return (

                            <button
                                key={mossa.id}
                                onClick={() => usaMossa(mossa)}
                                disabled={
                                    !mioTurno ||
                                    esaurita ||
                                    bloccata
                                }
                            >

                                {mossa.nome}

                                {mossa.danno
                                    ? ` (${mossa.danno} DMG)`
                                    : ''
                                }

                                {isComune && utilizziMassimi != null
                                    ? ` (${utilizziRimanenti}/${utilizziMassimi})`
                                    : ''
                                }

                                {esaurita
                                    ? ' - Esaurita'
                                    : bloccata
                                        ? ' - Bloccata'
                                        : ''
                                }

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

                <h3 className="battle-log__title">
                    Registro battaglia
                </h3>

                <div className="battle-log__content">

                    {errore && (
                        <p className="battle-errore">
                            {errore}
                        </p>
                    )}

                    {log.slice(-4).map((riga, i) => (
                        <p key={i}>{riga}</p>
                    ))}

                </div>

            </div>
        </div>
    );
}