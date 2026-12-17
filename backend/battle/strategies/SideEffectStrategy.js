import sideEffects from '../effects/SideEffects.js';
import { MoveTypes } from '../../constants/MoveConstants.js';

export default class SideEffectStrategy {

    execute(attacker, defender, move) {
        
        if (!move || move.tipologia !== MoveTypes.EFFETTO) {
            throw new Error('La mossa non è di tipo Effetto');
        }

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