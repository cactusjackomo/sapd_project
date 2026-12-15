const TYPE_MULTIPLIERS = {
    'Brucoli': {
        'Brucoli': 1,
        'Mensa': 1.5,
        'Corso L': 1,
        'Creatori': 1
    },
    'Mensa': {
        'Brucoli': 1,
        'Mensa': 1,
        'Corso L': 1.5,
        'Creatori': 1
    },
    'Corso L': {
        'Brucoli': 1,
        'Mensa': 1,
        'Corso L': 1,
        'Creatori': 1
    },
    'Creatori': {
        'Brucoli': 1.5,
        'Mensa': 1.5,
        'Corso L': 1.5,
        'Creatori': 1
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