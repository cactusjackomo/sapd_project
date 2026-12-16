import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import friskImage from '../assets/img.png';
import './LoadingScreen.css';

export default function MatchmakingLoader() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const selectedCard = state?.selectedCard;
    if (!selectedCard?.tokenId || !selectedCard?.catalogId) {
        return <Navigate to="/select-card" replace />;
    }
    return (
        <div className="loading-overlay">
            <img src={friskImage} alt="Caricamento in corso" className="frisk-spinner" />
            <h2 className="loading-text">Ricerca partita in corso...</h2>
            <p className="loading-text">Carta: {selectedCard.name}</p>
            <p className="loading-text">Matchmaking non ancora collegato al server.</p>
            <button className="rpg-button" onClick={() => navigate('/select-card', { replace: true })}>Annulla ricerca</button>
        </div>
    );
}
