import { useEffect, useRef, useState } from 'react';

import coinHeads from '../../assets/animations/coin-heads.webm';
import coinTails from '../../assets/animations/coin-tails.webm';

import './CoinToss.css';

export default function CoinToss({ snapshot }) {
    const [animazioneTerminata, setAnimazioneTerminata] = useState(false);
    const videoRef = useRef(null);

    const { you, opponent, coinResult, firstPlayerId } = snapshot;
    const durataVideoMs = 3500;
    const startedAt =
        typeof snapshot.coinTossStartedAt === 'number' && Number.isFinite(snapshot.coinTossStartedAt)
            ? snapshot.coinTossStartedAt
            : Date.now();

    const tempoTrascorso = () => Math.max(0, Date.now() - startedAt);
    const esito = coinResult === 'TAILS' ? 'TAILS' : 'HEADS';
    const video = esito === 'HEADS' ? coinHeads : coinTails;

    const primoGiocatore = firstPlayerId === you.userId ? you : opponent;
    const giocatoreTesta =
        you.coinSide === 'HEADS'
            ? you
            : opponent.coinSide === 'HEADS'
                ? opponent
                : you;
    const giocatoreCroce = giocatoreTesta.userId === you.userId ? opponent : you;

    useEffect(() => {
        const videoElement = videoRef.current;
        if (!videoElement) return;

        let attivo = true;
        setAnimazioneTerminata(false);

        const sincronizzaVideo = () => {
            if (!attivo) return;
            const trascorso = tempoTrascorso();

            if (trascorso >= durataVideoMs) {
                videoElement.pause();
                if (Number.isFinite(videoElement.duration) && videoElement.duration > 0) {
                    videoElement.currentTime = videoElement.duration;
                }
                setAnimazioneTerminata(true);
                return;
            }

            const targetTime = trascorso / 1000;
            if (Number.isFinite(videoElement.duration) && videoElement.duration > 0) {
                videoElement.currentTime = Math.min(targetTime, videoElement.duration);
            } else {
                videoElement.currentTime = targetTime;
            }

            videoElement.play().catch(() => {
                if (attivo) setAnimazioneTerminata(true);
            });
        };

        if (videoElement.readyState >= 1) {
            sincronizzaVideo();
        } else {
            videoElement.addEventListener('loadedmetadata', sincronizzaVideo);
        }

        const fallbackTimer = setTimeout(() => {
            if (attivo) setAnimazioneTerminata(true);
        }, durataVideoMs + 1000);

        return () => {
            attivo = false;
            clearTimeout(fallbackTimer);
            videoElement.removeEventListener('loadedmetadata', sincronizzaVideo);
        };
    }, [startedAt, video]);

    return (
        <section className="coin-toss coin-toss--overlay" aria-live="polite">
            <div className="coin-toss__content">
                <header className="rpg-title">
                    <h2 className="rpg-title__main">Fuori Corso Fighters</h2>
                    <p className="rpg-title__sub">Lancio della moneta</p>
                </header>

                <div className="coin-toss__players">
                    <div className="coin-toss__player">
                        <p>{giocatoreTesta.username}</p>
                        <span>TESTA</span>
                    </div>

                    <span className="coin-toss__vs">VS</span>

                    <div className="coin-toss__player">
                        <p>{giocatoreCroce.username}</p>
                        <span>CROCE</span>
                    </div>
                </div>

                <video
                    ref={videoRef}
                    className="coin-toss__video"
                    src={video}
                    muted
                    playsInline
                    preload="auto"
                    onEnded={() => setAnimazioneTerminata(true)}
                    onError={() => setAnimazioneTerminata(true)}
                />

                <div className="coin-toss__result" role="status">
                    {animazioneTerminata ? (
                        <>
                            <h3>È uscita {esito === 'HEADS' ? 'testa' : 'croce'}!</h3>
                            <p>
                                {primoGiocatore.userId === you.userId
                                    ? 'Inizi tu la battaglia!'
                                    : `${primoGiocatore.username} inizia la battaglia!`}
                            </p>
                        </>
                    ) : (
                        <p>Lancio della moneta in corso...</p>
                    )}
                </div>
            </div>
        </section>
    );
}
