import { MoveCategories, MoveEffects } from '../constants/MoveConstants.js';

export default class BattleCard {

    constructor(card) {

        this.id = String(card._id);
        this.nome = card.nome;
        this.tipo = card.tipo;
        this.maxHp = card.hp;
        this.tokenId = card.tokenId ?? card.nftTokenId ?? null;
        this.hp = card.hp;
        this.immagine = card.immagine;
        this.moves = [
            card.mossaPersonalizzata,
            card.mossaComune
        ];

        console.log('Carta:', this.nome);

        console.table(this.moves.map(move => ({
            id: String(move?._id),
            nome: move?.nome,
            categoria: move?.categoria,
            tipologia: move?.tipologia,
            sideEffect: move?.sideEffect
        })));

        this.sideEffectUses = 0; 
        this.commonMoveBlockedTurns = 0; //Turni rimanenti durante la quale la mossa comune è bloccata
    }

    getCommonMoveMaxUses() {
        const commonMove = this.moves.find(
            move => move?.categoria === MoveCategories.COMUNE
        );

        switch (commonMove?.sideEffect) {

            // CREATORI
            case MoveEffects.LUCKY_WHEEL:
                return 1;

            // BRUCOLI
            case MoveEffects.FULL_HEAL:
                return 1;

            // CORSO L
            case MoveEffects.BLOCK_COMMON_MOVE:
                return 1;

            // MENSA
            case MoveEffects.HALF_HEAL:
                return 2;

            default:
                return null;
        }
    }


    takeDamage(amount) {
        if (!Number.isFinite(amount) || amount < 0) {
            throw new Error('Danno non valido');
        }
        this.hp = Math.max(0, this.hp - amount);
    }

    getCommonMoveRemainingUses() {
        const maxUses = this.getCommonMoveMaxUses();

        if (maxUses === null) {
            return null;
        }

        return Math.max(0, maxUses - this.sideEffectUses);
    }

    isCommonMoveExhausted() {
        return this.getCommonMoveRemainingUses() === 0;
    }


    heal(amount) {
        if(!Number.isFinite(amount) || amount < 0) {
            throw new Error('Valore di cura non valido');
        }
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    isDefeated() {
        return this.hp <= 0;
    }

}