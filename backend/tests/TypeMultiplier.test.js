import assert from 'node:assert/strict';

import { CardTypes } from '../constants/CardTypes.js';
import { getTypeMultiplier } from '../battle/TypeMultiplier.js';

assert.equal(
    getTypeMultiplier(CardTypes.BRUCOLI, CardTypes.MENSA),
    1.5
);

assert.equal(
    getTypeMultiplier(CardTypes.MENSA, CardTypes.CORSO_L),
    1.5
);

assert.equal(
    getTypeMultiplier(CardTypes.CORSO_L, CardTypes.BRUCOLI),
    1
);

assert.equal(
    getTypeMultiplier(CardTypes.CREATORI, CardTypes.BRUCOLI),
    1.5
);

assert.equal(
    getTypeMultiplier(CardTypes.CREATORI, CardTypes.CREATORI),
    1
);

assert.throws(
    () => getTypeMultiplier('Tipo inesistente', CardTypes.MENSA),
    /Tipo di carta non valido/
);

console.log('TUTTI I TEST SUPERATI');