import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

import { getCardCatalog, findCatalogCard} from '../../services/cardService.js';

import CardImage from './CardImage.jsx';

import './CardPreview.css';

export default function CardPreview({ card, onClose }) {
    const dialogRef = useRef(null);

    const { authFetch } = useAuth();

    const [battleCard, setBattleCard] = useState(null);
    const [movesLoading, setMovesLoading] = useState(true);
    const [movesError, setMovesError] = useState('');

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }
        };
    }, []);

    useEffect(() => {
        if (!card) return;

        const controller = new AbortController();

        setBattleCard(null);
        setMovesLoading(true);
        setMovesError('');

        const loadMoves = async () => {
            try {
                const catalog = await getCardCatalog(
                    authFetch,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                const match = findCatalogCard(card, catalog);

                if (!match) {
                    throw new Error('Mosse della carta non disponibili.');
                }

                setBattleCard(match);

            } catch (err) {
                if (!controller.signal.aborted) {
                    setMovesError(err.message);
                }

            } finally {
                if (!controller.signal.aborted) {
                    setMovesLoading(false);
                }
            }
        };

        loadMoves();

        return () => controller.abort();

    }, [card, authFetch]);

    if (!card) return null;

    return (
        <dialog
            ref={dialogRef}
            className="card-preview"
            aria-label={`Anteprima di ${card.name}`}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div className="card-preview__content">
                <button
                    type="button"
                    className="card-preview__close"
                    aria-label="Chiudi anteprima"
                    onClick={onClose}
                    autoFocus
                >
                    ×
                </button>

                <CardImage
                    rawImageUri={card.rawImageUri}
                    alt={card.name}
                    className="card-preview__image"
                />

                <h3 className="card-preview__name">
                    {card.name}
                </h3>

                <div className="card-preview__details">
            
                    <p>ID: #{card.tokenId}</p>

                    <p>Tipo: {card.tipo || 'Non disponibile'}</p>

                    <p>Rarità: {card.rarita || 'Non disponibile'}</p>
                </div>

                <div className="card-preview__moves">
                    <h4 className="card-preview__moves-title">
                        Mosse
                    </h4>

                    {movesLoading && (
                        <p>Caricamento mosse...</p>
                    )}

                    {movesError && (
                        <p className="rpg-error" role="alert">
                            {movesError}
                        </p>
                    )}

                    {battleCard?.mossaPersonalizzata && (
                        <div className="card-preview__move">
                            <h5>
                                {battleCard.mossaPersonalizzata.nome}
                            </h5>

                            <p className="card-preview__damage">
                                Danno: {battleCard.mossaPersonalizzata.danno}
                            </p>
                        </div>
                    )}

                    {battleCard?.mossaComune && (
                        <div className="card-preview__move">
                            <h5>
                                {battleCard.mossaComune.nome}
                            </h5>

                            <p className="card-preview__effect">
                                Effetto: {
                                    battleCard.mossaComune.descrizione ||
                                    'Descrizione non disponibile'
                                }
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </dialog>
    );
}
