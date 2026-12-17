import assert from 'node:assert/strict';

import BattleCard from '../battle/BattleCard.js';
import sideEffects from '../battle/effects/SideEffects.js';

import { CardTypes } from '../constants/CardTypes.js';

import {
    MoveCategories,
    MoveTypes,
    MoveEffects
} from '../constants/MoveConstants.js';

function createCard(tipo) {

    return new BattleCard({
        _id: '1',
        nome: 'Carta di prova',
        tipo,
        hp: 100,

        mossaPersonalizzata: {
            nome: 'Attacco di prova',
            categoria: MoveCategories.PERSONALIZZATA,
            tipologia: MoveTypes.DANNO,
            danno: 20
        },

        mossaComune: {}
    });
}


// TEST 1 - FULL_HEAL

const brucoli = createCard(CardTypes.BRUCOLI);

brucoli.takeDamage(70);

sideEffects[MoveEffects.FULL_HEAL](brucoli);

assert.equal(brucoli.hp, 100);
assert.equal(brucoli.sideEffectUses, 1);

assert.throws(
    () => sideEffects[MoveEffects.FULL_HEAL](brucoli),
    /Hai già utilizzato questa mossa/
);

console.log('TEST 1 SUPERATO - FULL_HEAL');


// TEST 2 - HALF_HEAL

const mensa = createCard(CardTypes.MENSA);

mensa.takeDamage(80);

sideEffects[MoveEffects.HALF_HEAL](mensa);

assert.equal(mensa.hp, 70);
assert.equal(mensa.sideEffectUses, 1);

sideEffects[MoveEffects.HALF_HEAL](mensa);

assert.equal(mensa.hp, 100);
assert.equal(mensa.sideEffectUses, 2);

assert.throws(
    () => sideEffects[MoveEffects.HALF_HEAL](mensa),
    /Hai esaurito gli utilizzi/
);

console.log('TEST 2 SUPERATO - HALF_HEAL');


// TEST 3 - BLOCK_COMMON_MOVE

const corsoL = createCard(CardTypes.CORSO_L);
const defender = createCard(CardTypes.MENSA);

sideEffects[MoveEffects.BLOCK_COMMON_MOVE](
    corsoL,
    defender
);

assert.equal(defender.commonMoveBlockedTurns, 1);

console.log('TEST 3 SUPERATO - BLOCK_COMMON_MOVE');


// TEST 4 - LUCKY_WHEEL

const creatore = createCard(CardTypes.CREATORI);
const opponent = createCard(CardTypes.BRUCOLI);

const result = sideEffects[MoveEffects.LUCKY_WHEEL](
    creatore,
    opponent
);

if (result.success) {

    assert.equal(result.damage, 60);
    assert.equal(opponent.hp, 40);

} else {

    assert.equal(result.damage, 0);
    assert.equal(opponent.hp, 100);
}

// La mossa originale non deve essere modificata
assert.equal(creatore.moves[0].danno, 20);

console.log('TEST 4 SUPERATO - LUCKY_WHEEL');

console.log('\nTUTTI I TEST SUPERATI');