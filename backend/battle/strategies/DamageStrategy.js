import { getTypeMultiplier } from '../TypeMultiplier.js';

export default class DamageStrategy {

    execute(attacker, defender, move) {

        const multiplier = getTypeMultiplier(
            attacker.tipo,
            defender.tipo
        );

        const damage = Math.floor(
            move.danno * multiplier
        );

        const previousHp = defender.hp;

        defender.hp = Math.max(0, defender.hp - damage);

        return {
            type: 'DAMAGE',
            move: move.nome,
            baseDamage: move.danno,
            multiplier,
            damage,
            hpLost: previousHp - defender.hp,
            remainingHp: defender.hp
        };
    }
}