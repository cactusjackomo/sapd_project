import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import friskImage from '../assets/img.png'; // Assicurati che il percorso sia corretto
import './LoadingScreen.css';

export default function MatchmakingLoader() {
    const navigate = useNavigate();

    useEffect(() => {
        // Simuliamo la ricerca della partita con un timer.
        // Quando il backend troverà un avversario, farai la navigate('/partita')
        const timer = setTimeout(() => {
            navigate('/home'); // Sostituisci '/partita' con la tua rotta reale del gioco
        }, 4000); // Aspetta 4 secondi

        // Pulizia del timer se il componente viene smontato
        return () => clearTimeout(timer);
    }, [navigate]);

    return (
        <div className="loading-overlay">
            <img
                src={friskImage}
                alt="Caricamento in corso"
                className="frisk-spinner"
            />
            <h2 className="loading-text">Ricerca partita in corso...</h2>
        </div>
    );
}