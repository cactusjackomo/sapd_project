import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './Login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Register() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [nomeUtente, setNomeUtente] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [conferma, setConferma] = useState('');
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrore('');

        if (password.length < 6) {
            setErrore('La password deve essere lunga almeno 6 caratteri.');
            return;
        }
        if (password !== conferma) {
            setErrore('Le password non coincidono. Riscrivile uguali.');
            return;
        }

        setCaricamento(true);

        try {
            const res = await fetch(`${API_URL}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', // serve per ricevere il cookie del refresh token
                body: JSON.stringify({
                    nomeUtente: nomeUtente.trim(),
                    email,
                    password
                })
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || 'Registrazione non riuscita');
            }

            // Il backend ha già creato la sessione: entriamo direttamente
            login(data.accessToken, data.user);
            navigate('/home');

        } catch (err) {
            setErrore(
                err.message === 'Failed to fetch'
                    ? 'Server non raggiungibile. Controlla che il backend sia avviato.'
                    : err.message
            );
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

                <section className="rpg-window" aria-labelledby="register-heading">
                    <h2 id="register-heading" className="rpg-window__heading">Registrazione</h2>
                    <p className="rpg-window__typewriter">Crea il tuo personaggio</p>

                    <form className="rpg-form" onSubmit={handleSubmit}>
                        <div className="rpg-field">
                            <label htmlFor="register-nome">Nome utente</label>
                            <input
                                id="register-nome"
                                type="text"
                                value={nomeUtente}
                                onChange={(e) => setNomeUtente(e.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <div className="rpg-field">
                            <label htmlFor="register-email">Email</label>
                            <input
                                id="register-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="rpg-field">
                            <label htmlFor="register-password">Password</label>
                            <input
                                id="register-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </div>

                        <div className="rpg-field">
                            <label htmlFor="register-conferma">Ripeti password</label>
                            <input
                                id="register-conferma"
                                type="password"
                                value={conferma}
                                onChange={(e) => setConferma(e.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </div>

                        {errore && (
                            <p key={errore} className="rpg-error" role="alert">
                                {errore}
                            </p>
                        )}

                        <button type="submit" className="rpg-button" disabled={caricamento} onClick={() => navigate('/')}>
                            {caricamento ? 'Creazione in corso...' : 'Crea account'}
                        </button>
                    </form>

                    <button type="button" className="rpg-link" onClick={() => navigate('/')}>
                        Hai già un account? Accedi
                    </button>
                </section>

                <p className="rpg-tagline">
                    Metti in palio la tua carta e vinci quella dell’avversario.
                </p>
            </div>
        </main>
    );
}