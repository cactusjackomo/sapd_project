import { useEffect, useRef, useState } from 'react';
import RpgBackground from './RpgBackground.jsx';
import './BattleResult.css';

const MOTIVI = {
    KNOCKOUT: 'Carta sconfitta',
    SURRENDER: 'Resa',
    TIMEOUT: 'Troppi turni saltati',
    DISCONNECTION: 'Disconnessione',
    DEPOSIT_CANCELLED: 'Depositi non completati',
    DOUBLE_DISCONNECTION: 'Entrambi i giocatori disconnessi'
};

const ATTESA_POST_ANIMAZIONE_SEC = 23;

export default function BattleResult({ risultato, urlCarta, onClose }) {
    const annullata = risultato.state === 'CANCELLED';
    const motivo = MOTIVI[risultato.reason] ?? risultato.reason;

    const cartaSconfittaRef = useRef(null);
    const destinazioneRef = useRef(null);
    const animazioneBattleIdRef = useRef(null);

    const [animazioneInCorso, setAnimazioneInCorso] = useState(false);
    const [animazioneCompletata, setAnimazioneCompletata] = useState(false);
    const [secondiRimanenti, setSecondiRimanenti] = useState(null);

    const attesaTerminata = annullata || (animazioneCompletata && secondiRimanenti === 0);

    useEffect(() => {
        const battleKey = risultato?.battleId ?? 'default';
        if (annullata || animazioneBattleIdRef.current === battleKey) return;

        let cartaAnimata = null;
        let animazione = null;
        let attivo = true;
        let avviata = false;

        setAnimazioneInCorso(false);
        setAnimazioneCompletata(false);
        setSecondiRimanenti(null);

        const timer = setTimeout(() => {
            if (!attivo || animazioneBattleIdRef.current === battleKey) return;
            animazioneBattleIdRef.current = battleKey;
            avviata = true;

            const origine = cartaSconfittaRef.current;
            const destinazione = destinazioneRef.current;

            if (!origine || !destinazione) {
                setAnimazioneCompletata(true);
                return;
            }

            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                setAnimazioneCompletata(true);
                return;
            }

            const partenza = origine.getBoundingClientRect();
            const arrivo = destinazione.getBoundingClientRect();

            if (partenza.width === 0 || arrivo.width === 0) {
                setAnimazioneCompletata(true);
                return;
            }

            const deltaX =
                arrivo.left + arrivo.width / 2 -
                partenza.left - partenza.width / 2;

            const deltaY =
                arrivo.top + arrivo.height / 2 -
                partenza.top - partenza.height / 2;

            const scala = Math.min(
                arrivo.width / partenza.width,
                arrivo.height / partenza.height
            );

            cartaAnimata = origine.cloneNode(true);
            cartaAnimata.classList.add('battle-end__flying-card');
            cartaAnimata.setAttribute('aria-hidden', 'true');

            Object.assign(cartaAnimata.style, {
                position: 'fixed',
                left: `${partenza.left}px`,
                top: `${partenza.top}px`,
                width: `${partenza.width}px`,
                height: `${partenza.height}px`,
                visibility: 'visible',
                margin: '0',
                zIndex: '10000',
                pointerEvents: 'none'
            });

            document.body.appendChild(cartaAnimata);
            setAnimazioneInCorso(true);

            animazione = cartaAnimata.animate(
                [
                    { transform: 'translate(0, 0) rotate(0deg) scale(1)' },
                    {
                        transform: `translate(${deltaX / 2}px, ${deltaY / 2 - 40}px) rotate(-12deg) scale(1.05)`,
                        offset: 0.5
                    },
                    { transform: `translate(${deltaX}px, ${deltaY}px) rotate(0deg) scale(${scala})` }
                ],
                {
                    duration: 2000,
                    easing: 'ease-in-out',
                    fill: 'forwards'
                }
            );

            animazione.onfinish = () => {
                if (!attivo) return;
                cartaAnimata?.remove();
                setAnimazioneInCorso(false);
                setAnimazioneCompletata(true);
            };
        }, 1500);

        return () => {
            attivo = false;
            clearTimeout(timer);
            if (!avviata && animazioneBattleIdRef.current === battleKey) {
                animazioneBattleIdRef.current = null;
            }
            animazione?.cancel();
            cartaAnimata?.remove();
        };
    }, [annullata, risultato?.battleId]);

    useEffect(() => {
        if (annullata || !animazioneCompletata) return;

        const scadenza = Date.now() + ATTESA_POST_ANIMAZIONE_SEC * 1000;
        const aggiorna = () => {
            const rimasti = Math.max(0, Math.ceil((scadenza - Date.now()) / 1000));
            setSecondiRimanenti(rimasti);
        };

        aggiorna();
        const intervallo = setInterval(aggiorna, 250);
        return () => clearInterval(intervallo);
    }, [annullata, animazioneCompletata]);

    return (
        <main className="rpg-login battle-end">
            <RpgBackground />
            <div className="battle-end__content">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">Fuori Corso Fighters</h1>
                    <p className="rpg-title__sub">
                        {annullata ? 'Partita annullata' : 'Battaglia terminata'}
                    </p>
                </header>

                {!annullata && (
                    <div className="battle-end__players">
                        {/* VINCITORE */}
                        <section className="battle-end__panel battle-end__panel--winner">
                            <h2>VINCITORE</h2>
                            <p className="battle-end__username">{risultato.winner.username}</p>

                            <div className="battle-end__cards">
                                <div className="battle-end__card-slot">
                                    <img
                                        className="battle-end__card"
                                        src={urlCarta(risultato.winner.card)}
                                        alt={risultato.winner.card.nome}
                                    />
                                    <p>{risultato.winner.card.nome}</p>
                                </div>

                                <div className="battle-end__card-slot">
                                    <div
                                        ref={destinazioneRef}
                                        className={`battle-end__destination ${
                                            animazioneCompletata ? 'battle-end__destination--received' : ''
                                        }`}
                                    >
                                        {animazioneCompletata ? (
                                            <img
                                                className="battle-end__card"
                                                src={urlCarta(risultato.loser.card)}
                                                alt={risultato.loser.card.nome}
                                            />
                                        ) : (
                                            <span>+</span>
                                        )}
                                    </div>
                                    <p>
                                        {animazioneCompletata ? risultato.loser.card.nome : 'Carta premio'}
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* SCONFITTO */}
                        <section className="battle-end__panel battle-end__panel--loser">
                            <h2>SCONFITTA</h2>
                            <p className="battle-end__username">{risultato.loser.username}</p>

                            <div className="battle-end__cards">
                                <div className="battle-end__card-slot">
                                    <div className="battle-end__loser-card">
                                        <img
                                            ref={cartaSconfittaRef}
                                            className="battle-end__card"
                                            src={urlCarta(risultato.loser.card)}
                                            alt={risultato.loser.card.nome}
                                            style={{
                                                visibility:
                                                    animazioneInCorso || animazioneCompletata
                                                        ? 'hidden'
                                                        : 'visible'
                                            }}
                                        />

                                        {animazioneCompletata && (
                                            <span className="battle-end__lost-label">
                                                Carta ceduta
                                            </span>
                                        )}
                                    </div>
                                    <p>{risultato.loser.card.nome}</p>
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {/* MOTIVAZIONE */}
                <div className="battle-end__reason">
                    <h3>Motivazione</h3>
                    <p>{motivo}</p>
                </div>

                {/* STATO + RITORNO AL MENU */}
                {!annullata && animazioneCompletata && !attesaTerminata && (
                    <p className="battle-end__transfer-status" role="status">
                        Transazione in corso ({secondiRimanenti}s)...
                    </p>
                )}

                <button
                    type="button"
                    className="rpg-button battle-end__menu"
                    onClick={onClose}
                    disabled={!attesaTerminata}
                >
                    Torna al menu
                </button>
            </div>
        </main>
    );
}
