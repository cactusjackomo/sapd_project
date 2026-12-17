import assert from 'node:assert/strict';

import BattleCard from '../battle/BattleCard.js';
import DamageStrategy from '../battle/strategies/DamageStrategy.js';
import { CardTypes } from '../constants/CardTypes.js';

const strategy = new DamageStrategy();

const move = {
    nome: 'Attacco di prova',
    danno: 30
};

const attacker = new BattleCard({
    _id: '1',
    nome: 'Carta di prova 1',
    tipo: CardTypes.BRUCOLI,
    hp: 100,
    mossaPersonalizzata: move,
    mossaComune: {}
});

const defender = new BattleCard({
    _id: '2',
    nome: 'Carta di prova 2',
    tipo: CardTypes.MENSA,
    hp: 100,
    mossaPersonalizzata: move,
    mossaComune: {}
});

// TEST 1 - Danno ed efficacia

const result = strategy.execute(
    attacker,
    defender,
    move
);

assert.equal(result.multiplier, 1.5);
assert.equal(result.damage, 45);
assert.equal(result.hpLost, 45);
assert.equal(defender.hp, 55);

console.log('TEST 1 SUPERATO - Calcolo del danno');

// TEST 2 - Sconfitta della carta

defender.takeDamage(100);

assert.equal(defender.hp, 0);
assert.equal(defender.isDefeated(), true);

console.log('TEST 2 SUPERATO - Sconfitta');

// TEST 3 - Cura

const healedCard = new BattleCard({
    _id: '3',
    nome: 'Carta di prova 3',
    tipo: CardTypes.MENSA,
    hp: 100,
    mossaPersonalizzata: move,
    mossaComune: {}
});

healedCard.takeDamage(30);
healedCard.heal(100);

assert.equal(healedCard.hp, 100);

console.log('TEST 3 SUPERATO - Cura');

// TEST 4 - Danno non valido

assert.throws(
    () => strategy.execute(attacker, healedCard, {
        nome: 'Mossa non valida',
        danno: -20
    }),
    /Danno base non valido/
);

console.log('TEST 4 SUPERATO - Validazione danno');

console.log('\nTUTTI I TEST SUPERATI');