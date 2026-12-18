import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import pacchettoImg from '../assets/pacchetto.svg';
import './Login.css';
import './Home.css';
import './Packs.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const IPFS_GATEWAY =
    import.meta.env.VITE_PINATA_GATEWAY ||
    'https://crimson-academic-cockroach-686.mypinata.cloud/ipfs/';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Dal valore "tipo" salvato nel database alla classe CSS della carta
function classeTipo(tipo) {
    const t = String(tipo || '').toLowerCase();
    if (t === 'brucoli') return 'brucoli';
    if (t === 'mensa') return 'mensa';
    if (t === 'corso l') return 'corso-l';
    if (t.startsWith('creatori')) return 'creatori';
    return 'neutra';
}

// Trasforma ipfs://... in un indirizzo scaricabile dal browser
function immagineUrl(uri) {
    if (!uri) return '';
    if (!uri.startsWith('ipfs://')) return uri;
    const base = IPFS_GATEWAY.endsWith('/') ? IPFS_GATEWAY : `${IPFS_GATEWAY}/`;
    return base + uri.slice('ipfs://'.length).replace(/^ipfs\//, '');
}

export default function Packs() {
    const { authFetch } = useAuth();
    const navigate = useNavigate();

    const [packs, setPacks] = useState([]);
    const [revealed, setRevealed] = useState(null); // carta appena ottenuta
    const [opening, setOpening] = useState(false);
    const [loading, setLoading] = useState(true);
    const [errore, setErrore] = useState('');

    // Cambiando questo numero i pacchetti vengono ricaricati dal server
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const loadPacks = async () => {
            try {
                const res = await authFetch(`${API_URL}/api/packs`);
                if (!res.ok) throw new Error('Impossibile caricare i pacchetti');
                const data = await res.json();
                if (cancelled) return;
                setPacks(data.packs);
                setErrore('');
            } catch (err) {
                if (cancelled) return;
                setErrore(
                    err.message === 'Failed to fetch'
                        ? 'Server non raggiungibile. Controlla che il backend sia avviato.'
                        : err.message
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadPacks();
        return () => {
            cancelled = true;
        };
    }, [authFetch, refresh]);

    // Apre il primo pacchetto disponibile
    const apriPacchetto = async () => {
        if (opening || packs.length === 0) return;
        setOpening(true);
        setErrore('');
        try {
            // l'attesa minima lascia vedere l'animazione anche se il server è veloce
            const [res] = await Promise.all([
                authFetch(`${API_URL}/api/packs/${packs[0]._id}/open`, { method: 'POST' }),
                sleep(800)
            ]);
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Impossibile aprire il pacchetto');
            setRevealed(data.card);
        } catch (err) {
            setErrore(err.message);
        } finally {
            setOpening(false);
        }
    };

    // Chiude la carta e torna ai pacchetti rimasti
    const continua = () => {
        setRevealed(null);
        setRefresh((n) => n + 1);
    };

    return (
        <main className="rpg-login">
            <div className="rpg-stars" aria-hidden="true" />
            <div className="rpg-skyline" aria-hidden="true" />
            <div className="rpg-scanlines" aria-hidden="true" />

            <div className="packs-screen">
                {revealed ? (
                    <div className="packs-reveal">
                        <div className={`rpg-carta rpg-carta--${classeTipo(revealed.tipo)} packs-card`}>
                            {revealed.immagine && (
                                <img
                                    src={immagineUrl(revealed.immagine)}
                                    alt={revealed.nome}
                                    className="packs-card__img"
                                />
                            )}
                            <h3 className="rpg-carta__nome">{revealed.nome}</h3>
                            <p className="rpg-carta__tipo">Tipo: {revealed.tipo}</p>
                            {revealed.hp && <p className="rpg-carta__tipo">HP: {revealed.hp}</p>}
                        </div>
                        <button className="rpg-button rpg-button--primary" onClick={continua}>
                            Continua
                        </button>
                    </div>
                ) : loading ? (
                    <p className="rpg-testo">Caricamento in corso...</p>
                ) : packs.length > 0 ? (
                    <button
                        className={`packs-pack${opening ? ' packs-pack--opening' : ''}`}
                        onClick={apriPacchetto}
                        disabled={opening}
                        aria-label="Apri il pacchetto"
                    >
                        {/* il livello 0 è il pacchetto davanti, gli altri stanno dietro */}
                        {Array.from({ length: Math.min(packs.length, 5) }, (_, i) => i)
                            .reverse()
                            .map((livello) => (
                                <img
                                    key={livello}
                                    src={pacchettoImg}
                                    alt={livello === 0 ? 'Pacchetto' : ''}
                                    className={`packs-pack__img packs-livello-${livello}`}
                                />
                            ))}
                        {packs.length > 1 && <span className="packs-pack__count">×{packs.length}</span>}
                    </button>
                ) : (
                    <p className="rpg-testo packs-vuoto">Non è disponibile nessun pacchetto</p>
                )}

                {errore && <p className="rpg-error" role="alert">{errore}</p>}

                {!revealed && (
                    <button className="rpg-button packs-back" onClick={() => navigate('/home')}>
                        Torna al menu
                    </button>
                )}
            </div>
        </main>
    );
}
