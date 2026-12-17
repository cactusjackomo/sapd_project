import { getTypeMultiplier } from '../TypeMultiplier.js';

export default class DamageStrategy {

    
    execute(attacker, defender, move) {

        //Validazione del danno base
        if (!Number.isFinite(move.danno) || move.danno <= 0) {
            throw new Error('Danno base non valido');
        }

        //Recupero del moltiplicatore di efficacia
        const multiplier = getTypeMultiplier(
            attacker.tipo,
            defender.tipo
        );

        //Calcolo del danno
        const damage = Math.floor(
            move.danno * multiplier
        );

        const previousHp = defender.hp;

        defender.takeDamage(damage);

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