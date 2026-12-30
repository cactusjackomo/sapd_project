import { useCallback, useEffect, useState } from 'react';

import { getOwnedCards } from '../../services/nftService.js';
import {
    getCachedCollection,
    setCachedCollection
} from '../../services/collectionCache.js';
import { getFactionClass } from '../../constants/factions.js';

import CardImage from './CardImage.jsx';
import CardPreview from './CardPreview.jsx';
import './CollectionSection.css';

export default function CollectionSection({ walletAddress }) {
    const normalizedWallet = String(walletAddress || '').trim().toLowerCase();
    const cachedInitial = normalizedWallet ? getCachedCollection(normalizedWallet) : null;

    const [cards, setCards] = useState(cachedInitial ?? []);
    const [loadingCards, setLoadingCards] = useState(
        Boolean(normalizedWallet) && !cachedInitial
    );
    const [cardsError, setCardsError] = useState('');
    const [selectedCard, setSelectedCard] = useState(null);

    const caricaDaBlockchain = useCallback(async (force = false) => {
        if (!normalizedWallet) return;

        const cached = !force ? getCachedCollection(normalizedWallet) : null;
        if (cached) {
            setCards(cached);
            setCardsError('');
            setLoadingCards(false);
            return;
        }

        setLoadingCards(true);
        setCardsError('');

        try {
            const ownedCards = await getOwnedCards(walletAddress);
            setCachedCollection(normalizedWallet, ownedCards);
            setCards(ownedCards);
            setCardsError('');
        } catch (err) {
            setCardsError(err.message || 'Impossibile caricare la collezione NFT.');
        } finally {
            setLoadingCards(false);
        }
    }, [normalizedWallet, walletAddress]);

    useEffect(() => {
        setSelectedCard(null);
        setCardsError('');

        if (!normalizedWallet) {
            setCards([]);
            setLoadingCards(false);
            return;
        }

        let cancelled = false;
        const cached = getCachedCollection(normalizedWallet);

        if (cached) {
            setCards(cached);
            setLoadingCards(false);
            return;
        }

        setCards([]);
        setLoadingCards(true);

        getOwnedCards(walletAddress)
            .then((ownedCards) => {
                if (cancelled) return;
                setCachedCollection(normalizedWallet, ownedCards);
                setCards(ownedCards);
                setCardsError('');
            })
            .catch((err) => {
                if (cancelled) return;
                setCardsError(err.message || 'Impossibile caricare la collezione NFT.');
            })
            .finally(() => {
                if (!cancelled) setLoadingCards(false);
            });

        return () => {
            cancelled = true;
        };
    }, [normalizedWallet, walletAddress]);

    return (
        <section
            className="rpg-window collection-section"
            aria-label="Collezione Carte"
        >
            <div className="collection-section__header">
                <h2 className="rpg-window__heading">
                    La tua Collezione
                </h2>
            </div>

            {!normalizedWallet && (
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

            {normalizedWallet && !loadingCards &&
                !cardsError && cards.length === 0 && (
                    <p className="rpg-testo rpg-testo--secondario">
                        Non hai ancora nessuna carta.
                        Apri un pacchetto!
                    </p>
                )}

            {!loadingCards && !cardsError && cards.length > 0 && (
                <ul className="rpg-carte">
                    {cards.map((carta) => {
                        const classeTipo = getFactionClass(carta.tipo);

                        return (
                            <li
                                key={carta.tokenId}
                                className={`rpg-carta rpg-carta--${classeTipo}`}
                            >
                                <button
                                    type="button"
                                    className="collection-card-button"
                                    aria-label={`Visualizza ${carta.name}, NFT ${carta.tokenId}`}
                                    aria-haspopup="dialog"
                                    onClick={() => setSelectedCard(carta)}
                                >
                                    <CardImage
                                        rawImageUri={carta.rawImageUri}
                                        alt={carta.name}
                                        className="rpg-carta__img"
                                    />

                                    <span className="rpg-carta__nome">
                                        {carta.name}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            {normalizedWallet && (
                <div className="collection-section__footer">
                    <button
                        type="button"
                        className="rpg-button rpg-button--small"
                        onClick={() => caricaDaBlockchain(true)}
                        disabled={loadingCards}
                    >
                        Aggiorna
                    </button>
                </div>
            )}

            {selectedCard && (
                <CardPreview
                    card={selectedCard}
                    onClose={() => setSelectedCard(null)}
                />
            )}
        </section>
    );
}
