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

export default function BattleResult({risultato, settlement, urlCarta, onClose}) {
    console.log('RISULTATO BATTAGLIA:', risultato);
    console.log('STATO SETTLEMENT:', settlement);

    const annullata = risultato.state === 'CANCELLED';
    const motivo = MOTIVI[risultato.reason] ?? risultato.reason;
    const trasferimentoCompletato = settlement?.status === 'completed';
    const erroreTrasferimento = settlement?.status === 'error';
    const cartaSconfittaRef = useRef(null);
    const destinazioneRef = useRef(null);
    const [trasferimentoInCorso, setTrasferimentoInCorso] = useState(false);
    const [animazioneCompletata, setAnimazioneCompletata] = useState(false);
    const [attesaScaduta, setAttesaScaduta] = useState(false);
    const puoTornareAlMenu = annullata || erroreTrasferimento || animazioneCompletata || (attesaScaduta && !trasferimentoCompletato);
    

    useEffect(() => {
        if (
            annullata ||
            trasferimentoCompletato ||
            erroreTrasferimento
        ) {
            return;
        }

        const timer = setTimeout(() => {
            setAttesaScaduta(true);
        }, 30000);

        return () => clearTimeout(timer);

    }, [
        annullata,
        trasferimentoCompletato,
        erroreTrasferimento
]);

    useEffect(() => {
        if (annullata || !trasferimentoCompletato) return;
        
        let cartaAnimata = null;
        let animazione = null;
        let attivo = true;

        const timer = setTimeout(() => {

            const origine = cartaSconfittaRef.current;
            const destinazione = destinazioneRef.current;

            if (!origine || !destinazione) {
                setAnimazioneCompletata(true);
                return;
            }

            if (
                window.matchMedia(
                    '(prefers-reduced-motion: reduce)'
                ).matches
            ) {
                setAnimazioneCompletata(true);
                return;
            }

            const partenza = origine.getBoundingClientRect();
            const arrivo = destinazione.getBoundingClientRect();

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

            cartaAnimata.classList.add(
                'battle-end__flying-card'
            );

            cartaAnimata.setAttribute('aria-hidden', 'true');

            Object.assign(cartaAnimata.style, {
                position: 'fixed',
                left: `${partenza.left}px`,
                top: `${partenza.top}px`,
                width: `${partenza.width}px`,
                height: `${partenza.height}px`,
                visibility: 'visible',
                margin: '0',
                pointerEvents: 'none'
            });

            document.body.appendChild(cartaAnimata);

            setTrasferimentoInCorso(true);

            animazione = cartaAnimata.animate(
                [
                    {
                        transform:
                            'translate(0, 0) rotate(0deg) scale(1)'
                    },
                    {
                        transform:
                            `translate(${deltaX / 2}px, ${deltaY / 2 - 40}px) rotate(-12deg) scale(1.05)`,
                        offset: 0.5
                    },
                    {
                        transform:
                            `translate(${deltaX}px, ${deltaY}px) rotate(0deg) scale(${scala})`
                    }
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

                setTrasferimentoInCorso(false);
                setAnimazioneCompletata(true);

            };

        }, 1500);

        return () => {

            attivo = false;

            clearTimeout(timer);
            animazione?.cancel();
            cartaAnimata?.remove();

        };

    }, [annullata, trasferimentoCompletato]);




    return (
        <main className="rpg-login battle-end">
            <RpgBackground />
            <div className="battle-end__content">

                <header className="rpg-title">

                    <h1 className="rpg-title__main">
                        Fuori Corso Fighters
                    </h1>

                    <p className="rpg-title__sub">
                        {annullata
                            ? 'Partita annullata'
                            : 'Battaglia terminata'}
                    </p>

                </header>

                {!annullata && (

                    <div className="battle-end__players">
                        {/* VINCITORE */}
                        <section className="battle-end__panel battle-end__panel--winner">

                            <h2>VINCITORE</h2>

                            <p className="battle-end__username">
                                {risultato.winner.username}
                            </p>

                            <div className="battle-end__cards">

                                <div className="battle-end__card-slot">

                                    <img
                                        className="battle-end__card"
                                        src={urlCarta(risultato.winner.card)}
                                        alt={risultato.winner.card.nome}
                                    />

                                    <p>
                                        {risultato.winner.card.nome}
                                    </p>

                                </div>

                                <div className="battle-end__card-slot">

                                    <div
                                        ref={destinazioneRef}
                                        className={`battle-end__destination ${
                                            animazioneCompletata
                                                ? 'battle-end__destination--received'
                                                : ''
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
                                        {animazioneCompletata
                                            ? risultato.loser.card.nome
                                            : 'Carta premio'}
                                    </p>

                                </div>

                            </div>

                        </section>


                        {/* SCONFITTO */}

                        <section className="battle-end__panel battle-end__panel--loser">

                            <h2>SCONFITTA</h2>

                            <p className="battle-end__username">
                                {risultato.loser.username}
                            </p>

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
                                                    trasferimentoInCorso || animazioneCompletata
                                                        ? 'hidden'
                                                        : 'visible'
                                            }}
                                        />

                                        {animazioneCompletata && (

                                            <span className="battle-end__lost-label">
                                                {settlement?.simulated
                                                    ? 'Cessione simulata'
                                                    : 'Carta ceduta'}
                                            </span>

                                        )}

                                    </div>

                                    <p>
                                        {risultato.loser.card.nome}
                                    </p>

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


                {/* STATO DEL TRASFERIMENTO */}

                {!annullata && (
                    <div
                        className="battle-end__transfer-status"
                        role="status"
                    >

                        {erroreTrasferimento ? (

                            <p className="battle-end__error">
                                {settlement.message ||
                                    'Trasferimento della carta non confermato.'}
                            </p>

                        ) : animazioneCompletata ? (

                            <p className="battle-end__success">
                                {settlement.simulated
                                    ? 'Trasferimento simulato completato. Nessun NFT è stato trasferito realmente.'
                                    : 'La carta è stata trasferita al vincitore!'}
                            </p>

                        ) : trasferimentoInCorso ? (
                            <p>
                                {settlement?.simulated
                                    ? 'Simulazione del trasferimento...'
                                    : 'Consegna della carta al vincitore...'}
                            </p>
                        ) : trasferimentoCompletato ? (
                            <p>
                                Preparazione della consegna...
                            </p>
                        ) : (
                            <p>
                               {attesaScaduta
                                    ? 'Conferma non ancora ricevuta. Puoi tornare al menu.'
                                    : 'In attesa della conferma del trasferimento...'}
                            </p>
                        )}
                    </div>
)}


                {/* RITORNO AL MENU */}

                <button
                    type="button"
                    className="rpg-button battle-end__menu"
                    onClick={onClose}
                    disabled={!puoTornareAlMenu}
                >
                    Torna al menu
                </button>
            </div>

        </main>
    );
}