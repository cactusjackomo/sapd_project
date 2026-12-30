import { useCallback, useEffect, useState } from 'react';
import { getDepositiSospesi, recuperaDeposito } from '../utils/battleEscrowClient.js';
import { invalidateCollectionCache } from '../services/collectionCache.js';
import { socket } from '../socket.js';
import './DepositiSospesi.css';

export default function DepositiSospesi({ walletAddress }) {
    const [depositi, setDepositi] = useState([]);
    const [adesso, setAdesso] = useState(() => Date.now());
    const [inCorso, setInCorso] = useState('');
    const [errore, setErrore] = useState('');

    const carica = useCallback(
        () => getDepositiSospesi(walletAddress)
            .then(setDepositi)
            .catch(() => setErrore('Impossibile controllare le carte depositate')),
        [walletAddress]
    );

    useEffect(() => {
        if (!walletAddress) return;
        carica();
        const timer = setInterval(() => setAdesso(Date.now()), 30000);
        return () => clearInterval(timer);
    }, [walletAddress, carica]);

    const recupera = async (deposito) => {
        setErrore('');
        setInCorso(deposito.matchId);
        try {
            await recuperaDeposito(walletAddress, deposito);
            // avvisa il server: la partita in attesa dei depositi va chiusa
            if (!deposito.isLocked) socket.emit('matchmaking:cancel', {});
            invalidateCollectionCache(walletAddress);
            window.location.reload();
        } catch (error) {
            setErrore(error.shortMessage || error.message);
            setInCorso('');
        }
    };

    if (!depositi.length && !errore) return null;

    return (
        <section className="rpg-window">
            <h2 className="rpg-window__heading">Carte in deposito</h2>
            {errore && <p className="rpg-error" role="alert">{errore}</p>}
            <ul className="depositi">
                {depositi.map((deposito) => {
                    const presto = adesso < deposito.sbloccoMs;
                    return (
                        <li key={deposito.matchId} className="depositi__riga">
                            <span>
                                Partita {deposito.matchId.slice(0, 10)}
                                {presto && ` - rimborso dalle ${new Date(deposito.sbloccoMs).toLocaleTimeString('it-IT')}`}
                            </span>
                            <button
                                type="button"
                                className="rpg-button"
                                disabled={presto || inCorso !== ''}
                                onClick={() => recupera(deposito)}
                            >
                                {inCorso === deposito.matchId ? 'Attendi...' : 'Recupera'}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
