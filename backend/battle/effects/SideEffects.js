import DamageStrategy from '../strategies/DamageStrategy.js';
import { randomInt } from 'node:crypto';
import {MoveCategories, MoveTypes, MoveEffects} from '../../constants/MoveConstants.js';


const damageStrategy = new DamageStrategy();

const sideEffects = {

    // BRUCOLI: recupera tutti gli HP
    [MoveEffects.FULL_HEAL](attacker, defender) {

    if (attacker.isCommonMoveExhausted()) {
        throw new Error(
            'Hai già utilizzato questa mossa'
        );
    }

    const previousHp = attacker.hp;

    attacker.heal(attacker.maxHp);

    attacker.sideEffectUses++;

    return {
        effect: MoveEffects.FULL_HEAL,
        healedHp: attacker.hp - previousHp,
        remainingHp: attacker.hp,
        remainingUses: attacker.getCommonMoveRemainingUses()
    };
},

    // MENSA: recupera metà degli HP massimi
    [MoveEffects.HALF_HEAL](attacker, defender) {

    if (attacker.isCommonMoveExhausted()) {
        throw new Error(
            'Hai esaurito gli utilizzi di questa mossa'
        );
    }

    const previousHp = attacker.hp;

    const healAmount = Math.floor(attacker.maxHp / 2);

    attacker.heal(healAmount);

    attacker.sideEffectUses++;

    return {
        effect: MoveEffects.HALF_HEAL,
        healedHp: attacker.hp - previousHp,
        remainingHp: attacker.hp,
        remainingUses: attacker.getCommonMoveRemainingUses()
    };
},

    // CORSO L: blocca la mossa comune avversaria
    [MoveEffects.BLOCK_COMMON_MOVE](attacker, defender) {

        if (attacker.isCommonMoveExhausted()) {
            throw new Error(
                'Hai già utilizzato questa mossa'
            );
        }

        defender.commonMoveBlockedTurns = 1;

        attacker.sideEffectUses++;

        return {
            effect: MoveEffects.BLOCK_COMMON_MOVE,
            duration: 1,
            remainingUses: attacker.getCommonMoveRemainingUses()
        };
    },

    // CREATORI: ruota della fortuna
    [MoveEffects.LUCKY_WHEEL](attacker, defender) {

    if (attacker.isCommonMoveExhausted()) {
        throw new Error(
            'Hai già utilizzato questa mossa'
        );
    }

    const personalMove = attacker.moves.find(
        move => move.categoria === MoveCategories.PERSONALIZZATA
    );

    if (!personalMove) {
        throw new Error('Mossa personalizzata non trovata');
    }

    if (
        personalMove.tipologia !== MoveTypes.DANNO ||
        !Number.isFinite(personalMove.danno) ||
        personalMove.danno <= 0
    ) {
        throw new Error(
            'La ruota richiede una mossa di danno valida'
        );
    }

    const randomValue = randomInt(0, 100);

    // 30% di probabilità di fallimento
    if (randomValue >= 70) {

        attacker.sideEffectUses++;

        return {
            effect: MoveEffects.LUCKY_WHEEL,
            success: false,
            multiplier: 0,
            damage: 0,
            remainingHp: defender.hp,
            remainingUses: attacker.getCommonMoveRemainingUses()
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

    attacker.sideEffectUses++;

    return {
        effect: MoveEffects.LUCKY_WHEEL,
        success: true,
        ...result,
        wheelMultiplier: 2,
        remainingUses: attacker.getCommonMoveRemainingUses()
    };
}

};

export default sideEffects;