import { useState } from 'react';
import './Login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const FAZIONI = [
    { nome: 'Brucoli', classe: 'brucoli' },
    { nome: 'Mensa', classe: 'mensa' },
    { nome: 'Corso L', classe: 'corso-l' },
    { nome: 'Creatori', classe: 'creatori' }
];

export default function Register({ onRegisterSuccess, onLoginClick }) {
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
                body: JSON.stringify({ nomeUtente: nomeUtente.trim(), email, password })
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || 'Registrazione non riuscita');
            }

            localStorage.setItem('token', data.token);
            if (onRegisterSuccess) onRegisterSuccess(data);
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
                    {/* 23 caratteri: stessa lunghezza del testo del login, così l'animazione non cambia */}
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

                        <button type="submit" className="rpg-button" disabled={caricamento}>
                            {caricamento ? 'Creazione in corso...' : 'Crea account'}
                        </button>
                    </form>

                    <button type="button" className="rpg-link" onClick={onLoginClick}>
                        Hai già un account? Accedi
                    </button>
                </section>

                <ul className="rpg-factions" aria-label="Fazioni">
                    {FAZIONI.map((f) => (
                        <li key={f.classe} className={f.classe}>{f.nome}</li>
                    ))}
                </ul>

                <p className="rpg-tagline">
                    Metti in palio la tua carta e vinci quella dell’avversario.
                </p>
            </div>
        </main>
    );
}