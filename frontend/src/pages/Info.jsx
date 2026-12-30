import { useNavigate } from 'react-router-dom';
import RpgBackground from '../components/RpgBackground.jsx';
import './Info.css';

const PASSAGGI_SEPOLIA = [
    {
        titolo: '1. Apri MetaMask',
        descrizione: 'Apri l’estensione o l’app di MetaMask e sblocca il tuo wallet.'
    },
    {
        titolo: '2. Vai sulle reti',
        descrizione: 'Clicca sul selettore della rete in alto (oppure apri Impostazioni / Reti).'
    },
    {
        titolo: '3. Mostra le reti nascoste',
        descrizione: 'Attiva l’opzione per visualizzare anche le reti di test / reti nascoste (Show test networks).'
    },
    {
        titolo: '4. Seleziona Sepolia',
        descrizione: 'Scegli Ethereum Sepolia dall’elenco così depositi e battaglie avvengono sulla rete corretta.'
    }
];

export default function Info() {
    const navigate = useNavigate();

    return (
        <main className="rpg-login info-page">
            <RpgBackground />

            <div className="rpg-content rpg-content--ampio">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">
                        Fuori Corso Fighters
                    </h1>

                    <p className="rpg-title__sub">
                        Informazioni e configurazione rete
                    </p>
                </header>

                <section className="rpg-window info-card">
                    <h2 className="rpg-window__heading">
                        Come attivare Sepolia su MetaMask
                    </h2>

                    <ol className="info-steps">
                        {PASSAGGI_SEPOLIA.map((step) => (
                            <li key={step.titolo} className="info-step">
                                <strong>{step.titolo}</strong>
                                <p>{step.descrizione}</p>
                            </li>
                        ))}
                    </ol>

                    <div className="info-meta">
                        <span>Rete richiesta: <strong>Sepolia</strong></span>
                        <span>Chain ID: <strong>11155111</strong></span>
                    </div>

                    <div className="info-actions">
                        <button
                            type="button"
                            className="rpg-button rpg-button--primary"
                            onClick={() => navigate('/home')}
                        >
                            Torna al menu
                        </button>
                    </div>
                </section>
            </div>
        </main>
    );
}
