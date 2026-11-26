import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './Login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrore('');
        setCaricamento(true);

        try {
            const res = await fetch(`${API_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', // serve per ricevere il cookie del refresh token
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || 'Accesso non riuscito');
            }

            login(data.accessToken, data.user); // era login(data.token)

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

                <section className="rpg-window" aria-labelledby="login-heading">
                    <h2 id="login-heading" className="rpg-window__heading">Accesso</h2>
                    <p className="rpg-window__typewriter">Identificati, sfidante!</p>

                    <form className="rpg-form" onSubmit={handleSubmit}>
                        <div className="rpg-field">
                            <label htmlFor="login-email">Email</label>
                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="rpg-field">
                            <label htmlFor="login-password">Password</label>
                            <input
                                id="login-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        {errore && (
                            <p key={errore} className="rpg-error" role="alert">
                                {errore}
                            </p>
                        )}

                        <button type="submit" className="rpg-button" disabled={caricamento}>
                            {caricamento ? 'Accesso in corso...' : 'Entra nell’arena'}

                        </button>
                    </form>

                    <button type="button" className="rpg-link"  onClick={() => navigate('/register')}>
                        Nuovo giocatore? Crea un account
                    </button>
                </section>

                <p className="rpg-tagline">
                    Metti in palio la tua carta e vinci quella dell’avversario.
                </p>
            </div>
        </main>
    );
}