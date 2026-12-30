import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';
import { requestNonce, loginWithWallet} from '../services/authService.js';
import RpgBackground from '../components/RpgBackground.jsx';

import './Login.css';

const METAMASK_URL = 'https://metamask.io/download/';


export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(false);

    const apriMetaMask = () => {
        window.open(METAMASK_URL, '_blank', 'noopener');
    };

    const accedi = async () => {
    setErrore('');

    if (!window.ethereum) {
        apriMetaMask();
        return;
    }

    setCaricamento(true);

    try {
        // 1. Recupera l'indirizzo del wallet
        const [address] = await window.ethereum.request({
            method: 'eth_requestAccounts'
        });

        if (!address) {
            throw new Error('Nessun wallet selezionato');
        }

        // 2. Richiede il messaggio da firmare
        const nonceData = await requestNonce(address);

        // 3. Firma il messaggio tramite MetaMask
        const signature = await window.ethereum.request({
            method: 'personal_sign',
            params: [nonceData.message, address]
        });

        // 4. Autenticazione presso il backend
        const data = await loginWithWallet(address, signature);

        // 5. Aggiorna la sessione
        login(data.accessToken, data.user);

        navigate('/home');

    } catch (err) {
        if (err.code === 4001) {
            setErrore('Hai rifiutato la richiesta in MetaMask.');
        } else if (err.message === 'Failed to fetch') {
            setErrore(
                'Server non raggiungibile. Controlla che il backend sia avviato.'
            );
        } else {
            setErrore(err.message || 'Accesso non riuscito');
        }
    } finally {
        setCaricamento(false);
    }
};

    return (
        <main className="rpg-login login-page">
            <RpgBackground />

            <div className="rpg-content">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">Fuori Corso Fighters</h1>
                    <p className="rpg-title__sub">TCG Arena</p>
                </header>

                <section className="rpg-window" aria-labelledby="login-heading">
                    <h2 id="login-heading" className="rpg-window__heading">Accesso</h2>
                    <p className="rpg-window__typewriter">Collega il tuo wallet, sfidante!</p>

                    {errore && (
                        <p key={errore} className="rpg-error" role="alert">
                            {errore}
                        </p>
                    )}

                    <button
                        type="button"
                        className="rpg-button"
                        onClick={accedi}
                        disabled={caricamento}
                    >
                        {caricamento ? 'In attesa di MetaMask...' : 'Entra con MetaMask'}
                    </button>

                    <button type="button" className="rpg-link" onClick={apriMetaMask}>
                        Apri un wallet MetaMask
                    </button>
                </section>

                <p className="rpg-tagline">
                    Metti in palio la tua carta e vinci quella dell’avversario.
                </p>
            </div>
        </main>
    );
}