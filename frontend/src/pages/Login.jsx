import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './Login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const METAMASK_URL = 'https://metamask.io/download/';

const postJson = (url, body) =>
    fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // serve per ricevere il cookie del refresh token
        body: JSON.stringify(body)
    });

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(false);

    const metamaskPresente = Boolean(window.ethereum);

    const apriMetaMask = () => {
        window.open(METAMASK_URL, '_blank', 'noopener');
    };

    const accedi = async () => {
        setErrore('');

        // Senza MetaMask: reindirizzamento alla pagina di download
        if (!window.ethereum) {
            apriMetaMask();
            return;
        }

        setCaricamento(true);
        try {
            // 1. MetaMask chiede all'utente quale account usare
            const [address] = await window.ethereum.request({ method: 'eth_requestAccounts' });

            // 2. Il backend genera il messaggio da firmare
            const nonceRes = await postJson(`${API_URL}/api/auth/wallet/nonce`, { address });
            const nonceData = await nonceRes.json();
            if (!nonceRes.ok) throw new Error(nonceData.message);

            // 3. L'utente firma in MetaMask (gratis, nessuna transazione)
            const signature = await window.ethereum.request({
                method: 'personal_sign',
                params: [nonceData.message, address]
            });

            // 4. Il backend verifica la firma e restituisce i token
            const res = await postJson(`${API_URL}/api/auth/wallet/login`, { address, signature });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Accesso non riuscito');

            login(data.accessToken, data.user);
            navigate('/home');
        } catch (err) {
            if (err.code === 4001) {
                setErrore('Hai rifiutato la richiesta in MetaMask.');
            } else if (err.message === 'Failed to fetch') {
                setErrore('Server non raggiungibile. Controlla che il backend sia avviato.');
            } else {
                setErrore(err.message || 'Accesso non riuscito');
            }
        } finally {
            setCaricamento(false);
        }
    };

    return (
        <main className="rpg-login">
            <div className="rpg-stars" aria-hidden="true" />
            <div className="rpg-skyline" aria-hidden="true" />
            <div className="rpg-scanlines" aria-hidden="true" />

            <div className="rpg-content">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">Friends Battle</h1>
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