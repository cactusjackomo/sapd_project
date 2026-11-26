export default class BattleCard {

    constructor(card, personalMove, commonMove) {

        this.id = String(card._id);

        this.nome = card.nome;

        this.tipo = card.tipo;

        this.maxHp = card.hp;

        this.hp = card.hp;

        this.moves = [
            personalMove,
            commonMove
        ];

        this.sideEffectUses = 0; 

        this.commonMoveBlockedTurns = 0; //Turni rimanenti durante la quale la mossa comune è bloccata
    }

    isDefeated() {

        return this.hp <= 0;
    }

}