import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import friskImage from '../assets/img.png';
import { socket } from '../socket.js';
import './LoadingScreen.css';

export default function MatchmakingLoader() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const selectedCard = state?.selectedCard;
    const tokenId = selectedCard?.tokenId;
    const catalogId = selectedCard?.catalogId;

    const [stato, setStato] = useState('searching'); // searching | cancelled | error
    const [errore, setErrore] = useState('');

    useEffect(() => {
        if (!tokenId || !catalogId) return;

        let trovata = false;
        let attivo = true;

        const onFound = (dati) => {
            if (!attivo) return;

            trovata = true;
            navigate(`/battle/${dati.battleId}`, { replace: true });
        };
        const onFinished = () => {
            if (!attivo) return;
            setStato('cancelled');
        }

        socket.on('match:found', onFound);
        socket.on('battle:finished', onFinished);

        socket.emit('matchmaking:join', { tokenId }, (risposta) => {
            if (!attivo || risposta?.ok || risposta?.cancelled) return;
            setErrore(risposta?.message || 'Impossibile avviare la ricerca');
            setStato('error');
        });

        return () => {
            attivo = false;
            socket.off('match:found', onFound);
            socket.off('battle:finished', onFinished);
            // uscendo dalla pagina senza aver trovato un avversario, la ricerca viene annullata
            if (!trovata) socket.emit('matchmaking:cancel');
        };
    }, [tokenId, catalogId, navigate]);

    if (!tokenId || !catalogId) {
        return <Navigate to="/select-card" replace />;
    }

    const esci = () => navigate('/select-card', { replace: true });

    return (
        <div className="loading-overlay">
            <img src={friskImage} alt="Caricamento in corso" className="frisk-spinner" />

            {stato === 'searching' && (
                <>
                    <h2 className="loading-text">Ricerca partita in corso...</h2>
                    <p className="loading-subtext">Carta: {selectedCard.name}</p>
                    <button className="rpg-button" onClick={esci}>Annulla ricerca</button>
                </>
            )}

            {stato === 'cancelled' && (
                <>
                    <h2 className="loading-text">La partita è stata annullata.</h2>
                    <button className="rpg-button" onClick={esci}>Torna alla selezione</button>
                </>
            )}

            {stato === 'error' && (
                <>
                    <h2 className="loading-text">Impossibile cercare una partita</h2>
                    <p className="rpg-error" role="alert">{errore}</p>
                    <button className="rpg-button" onClick={esci}>Torna alla selezione</button>
                </>
            )}
        </div>
    );
}