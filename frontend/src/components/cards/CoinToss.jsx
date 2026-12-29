import { useEffect, useRef, useState } from 'react';
import RpgBackground from '../RpgBackground.jsx';

import coinHeads from '../../assets/animations/coin-heads.webm';
import coinTails from '../../assets/animations/coin-tails.webm';

import './CoinToss.css';

export default function CoinToss({ snapshot }) {

    const [animazioneTerminata, setAnimazioneTerminata] = useState(false);
    const videoRef = useRef(null);
    const { you, opponent, coinResult, firstPlayerId } = snapshot;
    const durataVideoMs = 3500;

    const tempoTrascorso = () =>
        Math.max(
            0,
            Date.now() - snapshot.coinTossStartedAt
        );
    const video = coinResult === 'HEADS' ? coinHeads : coinTails;
    const primoGiocatore = firstPlayerId === you.userId ? you : opponent;
    const giocatoreTesta = you.coinSide === 'HEADS' ? you : opponent;
    const giocatoreCroce = you.coinSide === 'TAILS' ? you : opponent;

    useEffect(() => {

        const videoElement = videoRef.current;

        if (!videoElement) return;

        const sincronizzaVideo = () => {

            const trascorso = tempoTrascorso();

            if (trascorso >= durataVideoMs) {

                videoElement.pause();

                if (Number.isFinite(videoElement.duration)) {
                    videoElement.currentTime =
                        videoElement.duration;
                }

                setAnimazioneTerminata(true);
                return;
            }

            videoElement.currentTime = trascorso / 1000;

            videoElement.play().catch(() => {
                setAnimazioneTerminata(true);
            });
        };

        if (videoElement.readyState >= 1) {
            sincronizzaVideo();
        } else {
            videoElement.addEventListener(
                'loadedmetadata',
                sincronizzaVideo
            );
        }

        return () => {
            videoElement.removeEventListener(
                'loadedmetadata',
                sincronizzaVideo
            );
        };

    }, [snapshot.coinTossStartedAt, video]);


    return (
        <main className="rpg-login coin-toss">

            <RpgBackground />

            <div className="coin-toss__content">

                <header className="rpg-title">
                    <h1 className="rpg-title__main">
                        Fuori Corso Fighters
                    </h1>

                    <p className="rpg-title__sub">
                        Lancio della moneta
                    </p>
                </header>

                <div className="coin-toss__players">

                    <div className="coin-toss__player">
                        <p>{giocatoreTesta.username}</p>
                        <span>TESTA</span>
                    </div>

                    <span className="coin-toss__vs">
                        VS
                    </span>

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
                    onEnded={() =>
                        setAnimazioneTerminata(true)
                    }
                    onError={() =>
                        setAnimazioneTerminata(true)
                    }
                />

                <div
                    className="coin-toss__result"
                    role="status"
                >
                    {animazioneTerminata ? (
                        <>
                            <h2>
                                È uscita {
                                    coinResult === 'HEADS'
                                        ? 'testa'
                                        : 'croce'
                                }!
                            </h2>

                            <p>
                                {primoGiocatore.userId === you.userId
                                    ? 'Inizi tu la battaglia!'
                                    : `${primoGiocatore.username} inizia la battaglia!`
                                }
                            </p>
                        </>
                    ) : (
                        <p>Lancio della moneta in corso...</p>
                    )}
                </div>

            </div>

        </main>
    );
}