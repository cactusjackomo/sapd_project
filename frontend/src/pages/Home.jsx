import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';

import RpgBackground from '../components/RpgBackground.jsx';
import CollectionSection from '../components/cards/CollectionSection.jsx';
import { getDepositiSospesi } from '../utils/battleEscrowClient.js';

import './Home.css';

export default function Home() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const walletAddress = user?.walletAddress || '';
    const rimandato = useLocation().state?.rimandato;

    // Carte rimaste nell'escrow (es. pagina chiusa o server riavviato): si va alla pagina di recupero
    useEffect(() => {
        if (!walletAddress || rimandato) return;
        let attivo = true;
        getDepositiSospesi(walletAddress)
            .then((depositi) => {
                if (attivo && depositi.some((d) => Date.now() >= d.sbloccoMs)) {
                    navigate('/recupero', { replace: true });
                }
            })
            .catch(() => {});
        return () => {
            attivo = false;
        };
    }, [walletAddress, rimandato, navigate]);

    return (
        <main className="rpg-login home-page">
            <RpgBackground />

            <div className="rpg-content rpg-content--ampio">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">
                        Fuori Corso Fighters
                    </h1>

                    <p className="rpg-title__sub">
                        TCG Arena
                    </p>
                </header>

                {user && (
                    <>
                        <section className="rpg-window">
                            <h2 className="rpg-window__heading">
                                Menu Principale
                            </h2>

                            <div className="rpg-menu-grid">
                                <button
                                    type="button"
                                    className="rpg-button rpg-button--primary"
                                    onClick={() =>
                                        navigate('/select-card')
                                    }
                                >
                                    Cerca Partita
                                </button>

                                <button
                                    type="button"
                                    className="rpg-button"
                                    onClick={() =>
                                        navigate('/packs')
                                    }
                                >
                                    Pacchetti
                                </button>

                                <button
                                    type="button"
                                    className="rpg-button"
                                    onClick={() =>
                                        navigate('/info')
                                    }
                                >
                                    Informazioni
                                </button>

                                <button
                                    type="button"
                                    className="rpg-button"
                                    onClick={logout}
                                >
                                    Logout
                                </button>
                            </div>
                        </section>

                        <CollectionSection
                            key={walletAddress}
                            walletAddress={walletAddress}
                        />
                    </>
                )}
            </div>
        </main>
    );
}
