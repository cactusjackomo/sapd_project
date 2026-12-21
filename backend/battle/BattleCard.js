export default class BattleCard {

    constructor(card) {

        this.id = String(card._id);

        this.nome = card.nome;

        this.tipo = card.tipo;

        this.maxHp = card.hp;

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

    takeDamage(amount) {
        if (!Number.isFinite(amount) || amount < 0) {
            throw new Error('Danno non valido');
        }
        this.hp = Math.max(0, this.hp - amount);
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