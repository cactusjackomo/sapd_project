import mongoose from 'mongoose';

const moveSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: true,
        trim: true
    },
    categoria: {
        type: String,
        required: true,
        enum: ['Personalizzata', 'Comune']
    },
    tipo: {
        type: String,
        enum: ['Brucoli', 'Mensa', 'Corso L', 'Creatori'],
        required: function () {
            return this.categoria === 'Comune';
        }
    },
    tipologia: {
        type: String,
        required: true,
        enum: ['Danno', 'Effetto']
    },
    danno: {
        type: Number,
        min: 1,
        max: 999,
        required: function() {
            return this.tipologia === 'Danno';
        }
    },
    sideEffect: {
        type: String,
        trim: true,
        enum: [
            'FULL_HEAL',
            'HALF_MEAL',
            'BLOCK_COMMON_MOVE',
            'LUCKY_WHEEL'
        ],
        required: function() {
            return this.tipologia === 'Effetto';
        }
    }
});

//Consente una sola mossa comune per ogni tipo
moveSchema.index(
    { tipo: 1 },
    {
        unique: true,
        partialFilterExpression: { categoria: 'Comune' }
    }
);

export default mongoose.model('Move', moveSchema);