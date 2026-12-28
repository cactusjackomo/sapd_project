import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';

import RpgBackground from '../components/RpgBackground.jsx';
import CardImage from '../components/cards/CardImage.jsx';

import { getOwnedCards } from '../services/nftService.js';

import {
    getCardCatalog,
    findCatalogCard
} from '../services/cardService.js';

import { getFactionClass } from '../constants/factions.js';

import BattleCardDetails from './BattleCardDetails.jsx';

import './SelectCard.css';


export default function SelectCard() {
    const { user, authFetch } = useAuth();
    const navigate = useNavigate();

    const walletAddress = user?.walletAddress || '';

    const [cards, setCards] = useState([]);
    const [loadingCards, setLoadingCards] = useState(
        Boolean(walletAddress)
    );
    const [cardsError, setCardsError] = useState('');

    const [catalog, setCatalog] = useState([]);
    const [catalogStatus, setCatalogStatus] = useState('loading');

    const [selectedCard, setSelectedCard] = useState(null);

    const battleCard = selectedCard
        ? findCatalogCard(selectedCard, catalog)
        : null;

    
// Carica il catalogo delle carte
useEffect(() => {
    const controller = new AbortController();

    setCatalogStatus('loading');

    const loadCatalog = async () => {
        try {
            const data = await getCardCatalog(
                authFetch,
                controller.signal
            );

            if (controller.signal.aborted) return;

            setCatalog(data);
            setCatalogStatus('ready');

        } catch {
            if (!controller.signal.aborted) {
                setCatalogStatus('error');
            }
        }
    };

    loadCatalog();

    return () => controller.abort();

}, [authFetch]);

// Carica le carte NFT possedute dal wallet
useEffect(() => {
    let cancelled = false;

    setCards([]);
    setCardsError('');
    setSelectedCard(null);

    if (!walletAddress) {
        setLoadingCards(false);
        return;
    }

    const loadCards = async () => {
        setLoadingCards(true);

        try {
            const ownedCards = await getOwnedCards(
                walletAddress
            );

            if (!cancelled) {
                setCards(ownedCards);
            }

        } catch (err) {
            if (!cancelled) {
                setCardsError(
                    err.message ||
                    'Impossibile caricare le carte NFT.'
                );
            }

        } finally {
            if (!cancelled) {
                setLoadingCards(false);
            }
        }
    };

    loadCards();

    return () => {
        cancelled = true;
    };

}, [walletAddress]);


    return (
        <main className="rpg-login select-card">
            <RpgBackground />

            <div className="rpg-content rpg-content--ampio rpg-content--selection">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">Fuori Corso Fighters</h1>
                    <p className="rpg-title__sub">Scegli la tua carta</p>
                </header>

                <section className="rpg-window" aria-label="Selezione Carta">
                    <div className="rpg-window__header">
                        <h2 className="rpg-window__heading">Scegli la tua carta</h2>
                        <button className="rpg-button" onClick={() => navigate('/home')}>
                            Torna al menu
                        </button>
                    </div>

                    {catalogStatus === 'loading' && (
                        <p className="rpg-testo">Caricamento statistiche...</p>
                    )}
                    {catalogStatus === 'error' && (
                        <p className="rpg-error" role="alert">
                            Catalogo non disponibile. Riprova tornando al menu.
                        </p>
                    )}
                    {!walletAddress && (
                        <p className="rpg-error" role="alert">
                            Wallet associato all'account non disponibile.
                        </p>
                    )}

                    {loadingCards && (
                        <p className="rpg-testo">
                            Caricamento carte dalla blockchain...
                        </p>
                    )}

                    {!loadingCards && cardsError && (
                        <p className="rpg-error" role="alert">
                            {cardsError}
                        </p>
                    )}

                    {walletAddress && !loadingCards && !cardsError && cards.length === 0 && (
                        <p className="rpg-testo rpg-testo--secondario">
                            Non hai ancora nessuna carta. Apri un pacchetto!
                        </p>
                    )}

                    {cards.length > 0 && (
                        <div className="rpg-selection-layout">
                            <ul className="rpg-carte">
                                {cards.map((carta) => {
                                    const classeTipo = getFactionClass(carta.tipo);
                                    return (
                                        <li
                                            key={carta.tokenId}
                                            className={`rpg-carta rpg-carta--${classeTipo}`}
                                            onClick={() => setSelectedCard(carta)}
                                        >
                                            <CardImage
                                                rawImageUri={carta.rawImageUri}
                                                alt={carta.name}
                                                className="rpg-carta__img"
                                            />
                                            <h3 className="rpg-carta__nome">{carta.name}</h3>
                                            <span className="rpg-carta__hp">ID #{carta.tokenId}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                            {selectedCard && (
                                <div
                                    className="sc-overlay"
                                    onClick={() => setSelectedCard(null)}
                                    onKeyDown={(e) => e.key === 'Escape' && setSelectedCard(null)}
                                >
                                    <div
                                        className="sc-overlay__panel"
                                        role="dialog"
                                        aria-modal="true"
                                        aria-label={selectedCard.name}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            className="sc-overlay__close"
                                            aria-label="Chiudi"
                                            autoFocus
                                            onClick={() => setSelectedCard(null)}
                                        >
                                            ✕
                                        </button>

                                        <div className="sc-overlay__carta">
                                            <CardImage
                                                rawImageUri={selectedCard.rawImageUri}
                                                alt={selectedCard.name}
                                                className="rpg-carta__img"
                                            />
                                        </div>

                                        <div className="sc-overlay__dettagli">
                                            <h3>{selectedCard.name}</h3>
                                            <BattleCardDetails
                                                card={catalogStatus === 'ready' ? battleCard : null}
                                                onSelect={() =>
                                                    navigate('/loader', {
                                                        state: {
                                                            selectedCard: {
                                                                ...selectedCard,
                                                                battleCard,
                                                                catalogId: battleCard?._id
                                                            }
                                                        }
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}