import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import './Login.css';
import './Home.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Home() {
    const { token, logout } = useAuth();
    const [account, setAccount] = useState(null);
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(true);

    useEffect(() => {
        if (!token) return;

        const controller = new AbortController();

        const caricaProfilo = async () => {
            try {
                const res = await fetch(`${API_URL}/api/auth/me`, {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal
                });

                if (res.status === 401) {
                    logout();
                    return;
                }

                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.message || 'Impossibile caricare il profilo');
                }
                setAccount(data);
            } catch (err) {
                if (err.name === 'AbortError') return;
                setErrore(
                    err.message === 'Failed to fetch'
                        ? 'Server non raggiungibile. Controlla che il backend sia avviato.'
                        : err.message
                );
            } finally {
                setCaricamento(false);
            }
        };

        caricaProfilo();
        return () => controller.abort();
    }, [token, logout]);

    const carte = account?.cartePossedute ?? [];

    return (
        <main className="rpg-login">
            <div className="rpg-stars" aria-hidden="true" />
            <div className="rpg-skyline" aria-hidden="true" />
            <div className="rpg-scanlines" aria-hidden="true" />

            <div className="rpg-content rpg-content--ampio">

                <header className="rpg-title" style={{ position: 'relative' }}>
                    <h1 className="rpg-title__main">Friends Battle</h1>
                    <p className="rpg-title__sub">TCG Arena</p>

                </header>

                {caricamento && !account && (
                    <section className="rpg-window">
                        <p className="rpg-testo">Caricamento in corso...</p>
                    </section>
                )}

                {errore && (
                    <section className="rpg-window">
                        <p className="rpg-error" role="alert">{errore}</p>
                    </section>
                )}

                {account && !caricamento && (
                    <>
                        <section className="rpg-window">
                            <h2 className="rpg-window__heading">Menu Principale</h2>

                            <div className="rpg-menu-grid">
                                <button className="rpg-button rpg-button--primary">
                                    Cerca Partita
                                </button>
                                <button className="rpg-button">
                                    Pacchetti
                                </button>
                                <button className="rpg-button" onClick={logout}>
                                    Logout
                                </button>
                            </div>
                        </section>


                        <section className="rpg-window">
                            <h2 className="rpg-window__heading">La tua Collezione</h2>
                            {carte.length === 0 ? (
                                <p className="rpg-testo rpg-testo--secondario">
                                    Non hai ancora carte nella collezione.
                                </p>
                            ) : (
                                <ul className="rpg-carte">
                                    {carte.map((carta) => (
                                        <li
                                            key={carta._id}
                                            className={`rpg-carta rpg-carta--${CLASSE_FAZIONE[carta.tipo] || 'neutra'}`}
                                        >
                                            <h3 className="rpg-carta__nome">{carta.nome}</h3>
                                            <p className="rpg-carta__tipo">{carta.tipo}</p>
                                            <p className="rpg-carta__hp">HP {carta.hp}</p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}