const EFFECT_LABELS = {
    FULL_HEAL: 'Recupera tutti gli HP (1 utilizzo).',
    HALF_HEAL: 'Recupera metà degli HP massimi (2 utilizzi).',
    HALF_MEAL: 'Effetto da verificare: codice non allineato al motore.',
    BLOCK_COMMON_MOVE: 'Blocca la mossa comune avversaria per 1 turno.',
    LUCKY_WHEEL: '70%: mossa personale con danno base doppio; 30%: nessun danno.'
};

function MoveDetails({ label, move }) {
    return (
        <div className="rpg-battle-move">
            <p><span className="sc-mossa">{label}:</span> {move.nome}</p>
            <p>{move.tipologia === 'Danno'
                ? `Danno base: ${move.danno}`
                : EFFECT_LABELS[move.sideEffect] || `Effetto: ${move.sideEffect}`}</p>
        </div>
    );
}

export function isBattleReady(card) {
    const validMove = (move) => move?.nome && (
        (move.tipologia === 'Danno' && Number.isFinite(move.danno) && move.danno > 0) ||
        (move.tipologia === 'Effetto' && Object.hasOwn(EFFECT_LABELS, move.sideEffect) && move.sideEffect !== 'HALF_MEAL')
    );
    return !!(card && Number.isFinite(card.hp) && card.hp > 0 &&
        validMove(card.mossaPersonalizzata) && validMove(card.mossaComune));
}

export default function BattleCardDetails({ card, onSelect }) {
    if (!card) return <p className="rpg-testo">Statistiche non disponibili o associazione ambigua.</p>;

    return (
        <>
            <span className="rpg-carta__hp">HP: {card.hp}</span>
            {card.mossaPersonalizzata && <MoveDetails label="Mossa personale" move={card.mossaPersonalizzata} />}
            {card.mossaComune && <MoveDetails label="Mossa comune" move={card.mossaComune} />}
            {!isBattleReady(card) && <p className="rpg-testo">Dati di combattimento incompleti o incoerenti.</p>}
            <button type="button" className="rpg-button" disabled={!isBattleReady(card)} onClick={onSelect}>
                Seleziona
            </button>
        </>
    );
}
