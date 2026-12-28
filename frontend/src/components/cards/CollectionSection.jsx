
import { useEffect, useState } from 'react';

import { getOwnedCards } from '../../services/nftService.js';
import { getFactionClass } from '../../constants/factions.js';

import CardImage from './CardImage.jsx';
import CardPreview from './CardPreview.jsx';
import './CollectionSection.css';

export default function CollectionSection({ walletAddress }) {
    const [cards, setCards] = useState([]);
    const [loadingCards, setLoadingCards] = useState(
        Boolean(walletAddress)
    );
    const [cardsError, setCardsError] = useState('');
    const [selectedCard, setSelectedCard] = useState(null);

    useEffect(() => {
        setCards([]);
        setCardsError('');
        setSelectedCard(null);
        setLoadingCards(false);

        if (!walletAddress) return;

        let cancelled = false;

        const loadOnChainCollection = async () => {
            setLoadingCards(true);

            try {
                const ownedCards = await getOwnedCards(walletAddress);

                if (!cancelled) {
                    setCards(ownedCards);
                }
            } catch (err) {
                if (!cancelled) {
                    setCardsError(
                        err.message ||
                        'Impossibile caricare la collezione NFT.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingCards(false);
                }
            }
        };

        loadOnChainCollection();

        return () => {
            cancelled = true;
        };
    }, [walletAddress]);

    return (
        <section
            className="rpg-window collection-section"
            aria-label="Collezione Carte"
        >
            <h2 className="rpg-window__heading">
                La tua Collezione
            </h2>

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

            {walletAddress && !loadingCards &&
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
            {selectedCard && (
                <CardPreview
                    card={selectedCard}
                    onClose={() => setSelectedCard(null)}
                />
            )}
        </section>
    );
}
