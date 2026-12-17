import assert from 'node:assert/strict';

import BattleCard from '../battle/BattleCard.js';
import SideEffectStrategy from '../battle/strategies/SideEffectStrategy.js';

import { CardTypes } from '../constants/CardTypes.js';

import {
    MoveCategories,
    MoveTypes,
    MoveEffects
} from '../constants/MoveConstants.js';

const strategy = new SideEffectStrategy();

const move = {
    nome: 'Mezza cura',
    categoria: MoveCategories.COMUNE,
    tipologia: MoveTypes.EFFETTO,
    sideEffect: MoveEffects.HALF_HEAL
};

const attacker = new BattleCard({
    _id: '1',
    nome: 'Angelo',
    tipo: CardTypes.MENSA,
    hp: 100,
    mossaPersonalizzata: {},
    mossaComune: move
});

const defender = new BattleCard({
    _id: '2',
    nome: 'Toty',
    tipo: CardTypes.CREATORI,
    hp: 120,
    mossaPersonalizzata: {},
    mossaComune: {}
});

attacker.takeDamage(70);


// TEST 1 - Esecuzione dell'effetto

const result = strategy.execute(
    attacker,
    defender,
    move
);

assert.equal(attacker.hp, 80);
assert.equal(result.type, 'EFFECT');
assert.equal(result.effect, MoveEffects.HALF_HEAL);
assert.equal(result.move, 'Mezza cura');
assert.equal(result.healedHp, 50);

console.log('TEST 1 SUPERATO - Esecuzione effetto');


// TEST 2 - Effetto inesistente

assert.throws(
    () => strategy.execute(attacker, defender, {
        tipologia: MoveTypes.EFFETTO,
        sideEffect: 'UNKNOWN_EFFECT'
    }),
    /Side effect non riconosciuto/
);

console.log('TEST 2 SUPERATO - Effetto inesistente');


// TEST 3 - Tipologia errata

assert.throws(
    () => strategy.execute(attacker, defender, {
        tipologia: MoveTypes.DANNO,
        danno: 20
    }),
    /La mossa non è di tipo Effetto/
);

console.log('TEST 3 SUPERATO - Tipologia errata');

console.log('\nTUTTI I TEST SUPERATI');