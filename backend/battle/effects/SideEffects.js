import DamageStrategy from '../strategies/DamageStrategy.js';
import { randomInt } from 'node:crypto';

const damageStrategy = new DamageStrategy();

const sideEffects = {

    // BRUCOLI: recupera tutti gli HP
    FULL_HEAL(attacker, defender) {

        if (attacker.sideEffectUses >= 1) {
            throw new Error(
                'Hai già utilizzato questa mossa'
            );
        }

        const previousHp = attacker.hp;

        attacker.hp = attacker.maxHp;
        attacker.sideEffectUses++;

        return {
            effect: 'FULL_HEAL',
            healedHp: attacker.hp - previousHp,
            remainingHp: attacker.hp,
            remainingUses: 1 - attacker.sideEffectUses
        };
    },

    // MENSA: recupera metà degli HP massimi
    HALF_HEAL(attacker, defender) {

        if (attacker.sideEffectUses >= 2) {
            throw new Error(
                'Hai esaurito gli utilizzi di questa mossa'
            );
        }

        const previousHp = attacker.hp;

        const healAmount = Math.floor(attacker.maxHp / 2);

        attacker.hp = Math.min(
            attacker.maxHp,
            attacker.hp + healAmount
        );
        //Da modificare: metà vita totale, non della rimanente
        attacker.sideEffectUses++;

        return {
            effect: 'HALF_HEAL',
            healedHp: attacker.hp - previousHp,
            remainingHp: attacker.hp,
            remainingUses: 2 - attacker.sideEffectUses
        };
    },

    // CORSO L: blocca la mossa comune avversaria
    BLOCK_COMMON_MOVE(attacker, defender) {

        defender.commonMoveBlockedTurns = 1;

        return {
            effect: 'BLOCK_COMMON_MOVE',
            duration: 1
        };
    },

    // CREATORI: ruota della fortuna
    LUCKY_WHEEL(attacker, defender) {

    const personalMove = attacker.moves.find(
        move => move.categoria === 'Personalizzata'
    );

    if (!personalMove) {
        throw new Error('Mossa personalizzata non trovata');
    }

    const randomValue = randomInt(0, 100);

    // 30% di probabilità di fallimento
    if (randomValue >= 70) {

        return {
            effect: 'LUCKY_WHEEL',
            success: false,
            multiplier: 0,
            damage: 0,
            remainingHp: defender.hp
        };
    }

    // 70% di probabilità di successo
    const boostedMove = {
        ...personalMove,
        danno: personalMove.danno * 2
    };

    const result = damageStrategy.execute(
        attacker,
        defender,
        boostedMove
    );

    return {
        effect: 'LUCKY_WHEEL',
        success: true,
        ...result,
        wheelMultiplier: 2
    };
}

};

export default sideEffects;