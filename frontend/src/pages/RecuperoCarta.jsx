import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getDepositiSospesi, recuperaDeposito } from '../utils/battleEscrowClient.js';
import { invalidateCollectionCache } from '../services/collectionCache.js';
import { socket } from '../socket.js';
import './RecuperoCarta.css';

export default function RecuperoCarta() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { user } = useAuth();
    const wallet = user?.walletAddress || '';

    const [depositi, setDepositi] = useState(null); // null = controllo in corso
    const [inCorso, setInCorso] = useState(false);
    const [errore, setErrore] = useState('');

    useEffect(() => {
        if (!wallet) return;
        let attivo = true;
        getDepositiSospesi(wallet)
            .then((lista) => {
                if (attivo) setDepositi(lista.filter((d) => Date.now() >= d.sbloccoMs));
            })
            .catch(() => {
                if (!attivo) return;
                setDepositi([]);
                setErrore('Impossibile controllare la carta depositata');
            });
        return () => {
            attivo = false;
        };
    }, [wallet]);

    const tornaAlMenu = () => navigate('/home', { replace: true, state: { rimandato: true } });

    const recupera = async () => {
        setErrore('');
        setInCorso(true);
        try {
            for (const deposito of depositi) {
                await recuperaDeposito(wallet, deposito);
                if (!deposito.isLocked) socket.emit('matchmaking:cancel');
            }
            invalidateCollectionCache(wallet);
            tornaAlMenu();
        } catch (error) {
            setErrore(error.shortMessage || error.message);
            setInCorso(false);
        }
    };

    let titolo = 'Hai una carta da recuperare';
    if (state) titolo = state.hoAbbandonato ? 'Hai abbandonato la partita' : "L'avversario ha abbandonato";
    const daRecuperare = depositi?.length > 0;

    return (
        <main className="rpg-login recupero">
            <section className="rpg-window recupero__finestra">
                <h1 className="rpg-window__heading">{titolo}</h1>

                <p className="rpg-testo">
                    {depositi === null && 'Controllo della tua carta...'}
                    {daRecuperare && 'La tua carta è ancora in deposito. Recuperala per rimetterla nella collezione.'}
                    {depositi?.length === 0 && !errore && 'Non hai carte da recuperare.'}
                </p>

                {errore && <p className="rpg-error" role="alert">{errore}</p>}

                {daRecuperare && (
                    <button type="button" className="rpg-button" onClick={recupera} disabled={inCorso}>
                        {inCorso ? 'Conferma su MetaMask...' : 'Recupera la carta'}
                    </button>
                )}

                {depositi !== null && (
                    <button type="button" className="recupero__link" onClick={tornaAlMenu} disabled={inCorso}>
                        {daRecuperare ? 'Più tardi' : 'Torna al menu'}
                    </button>
                )}
            </section>
        </main>
    );
}
