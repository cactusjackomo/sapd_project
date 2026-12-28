
import { useEffect, useRef } from 'react';

import CardImage from './CardImage.jsx';

import './CardPreview.css';

export default function CardPreview({ card, onClose }) {
    const dialogRef = useRef(null);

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
                    {card.tipo && (
                        <p>Tipo: {card.tipo}</p>
                    )}

                    {card.rarita && (
                        <p>Rarità: {card.rarita}</p>
                    )}

                    {card.personaggio && (
                        <p>Personaggio: {card.personaggio}</p>
                    )}

                    <p>ID #{card.tokenId}</p>
                </div>
            </div>
        </dialog>
    );
}
