import sideEffects from '../effects/SideEffects.js';

export default class SideEffectStrategy {

    execute(attacker, defender, move) {

        const effectName = move.sideEffect;

        if (!Object.hasOwn(sideEffects, effectName)) {
            throw new Error(
                `Side effect non riconosciuto: ${effectName}`
            );
        }

        const effect = sideEffects[effectName];

        const result = effect(attacker, defender);

        return {
            ...result,
            type: 'EFFECT',
            move: move.nome
        };
    }
}