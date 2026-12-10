import React, { useState } from 'react';
import arenaBg from '../assets/arena.png';
import './Battle.css';

export default function Battle({ playerCard, enemyCard }) {
    // Stati inizializzati dai dati della carta
    const [playerHp, setPlayerHp] = useState(playerCard.maxHp);
    const [enemyHp, setEnemyHp] = useState(enemyCard.maxHp);
    const [turn, setTurn] = useState('player'); // 'player' | 'enemy'
    const [battleLog, setBattleLog] = useState(['La battaglia ha inizio!']);

    const handleMove = (move) => {
        if (turn !== 'player' || playerHp <= 0 || enemyHp <= 0) return;

        // Calcolo danno al nemico
        const newEnemyHp = Math.max(0, enemyHp - move.damage);
        setEnemyHp(newEnemyHp);
        setBattleLog((prev) => [...prev, `${playerCard.name} usa ${move.name} (-${move.damage} HP)`]);

        if (newEnemyHp === 0) {
            setBattleLog((prev) => [...prev, 'Hai vinto! Conferma risultato su BattleEscrow...']);
            // Qui richiamerai la funzione del tuo contratto BattleEscrow.sol
            return;
        }

        setTurn('enemy');
        // Simula turno nemico dopo 1 secondo
        setTimeout(() => {
            const enemyMove = enemyCard.moves[0];
            const newPlayerHp = Math.max(0, playerHp - enemyMove.damage);
            setPlayerHp(newPlayerHp);
            setBattleLog((prev) => [...prev, `${enemyCard.name} risponde con ${enemyMove.name} (-${enemyMove.damage} HP)`]);
            setTurn('player');
        }, 1000);
    };

    return (
        <div className="battle-container" style={{ backgroundImage: `url(${arenaBg})` }}>
            {/* Zona Nemico (es. lato destro o superiore dell'arena) */}
            <div className="fighter-zone enemy">
                <h3>{enemyCard.name}</h3>
                <progress value={enemyHp} max={enemyCard.maxHp} />
                <span>{enemyHp} / {enemyCard.maxHp} HP</span>
            </div>

            {/* Zona Giocatore (es. lato sinistro o inferiore dell'arena) */}
            <div className="fighter-zone player">
                <h3>{playerCard.name}</h3>
                <progress value={playerHp} max={playerCard.maxHp} />
                <span>{playerHp} / {playerCard.maxHp} HP</span>

                <div className="moves-panel">
                    {playerCard.moves.map((move) => (
                        <button
                            key={move.id}
                            onClick={() => handleMove(move)}
                            disabled={turn !== 'player'}
                        >
                            {move.name} ({move.damage} DMG)
                        </button>
                    ))}
                </div>
            </div>

            {/* Log della battaglia */}
            <div className="battle-log">
                {battleLog.slice(-3).map((entry, i) => <p key={i}>{entry}</p>)}
            </div>
        </div>
    );
}