import { CardTypes } from '../constants/CardTypes.js';

const TYPE_MULTIPLIERS = {

    [CardTypes.BRUCOLI]: {
        [CardTypes.BRUCOLI]: 1,
        [CardTypes.MENSA]: 1.5,
        [CardTypes.CORSO_L]: 1,
        [CardTypes.CREATORI]: 1
    },

    [CardTypes.MENSA]: {
        [CardTypes.BRUCOLI]: 1,
        [CardTypes.MENSA]: 1,
        [CardTypes.CORSO_L]: 1.5,
        [CardTypes.CREATORI]: 1
    },

    [CardTypes.CORSO_L]: {
        [CardTypes.BRUCOLI]: 1,
        [CardTypes.MENSA]: 1,
        [CardTypes.CORSO_L]: 1,
        [CardTypes.CREATORI]: 1
    },

    [CardTypes.CREATORI]: {
        [CardTypes.BRUCOLI]: 1.5,
        [CardTypes.MENSA]: 1.5,
        [CardTypes.CORSO_L]: 1.5,
        [CardTypes.CREATORI]: 1
    }
};

export function getTypeMultiplier(attackerType, defenderType) {

    if (
        !Object.hasOwn(TYPE_MULTIPLIERS, attackerType) ||
        !Object.hasOwn(TYPE_MULTIPLIERS, defenderType)
    ) {
        throw new Error('Tipo di carta non valido');
    }

    return TYPE_MULTIPLIERS[attackerType][defenderType];
}