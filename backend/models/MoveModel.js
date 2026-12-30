import mongoose from 'mongoose';
import { CardTypes } from '../constants/CardTypes.js';
import {MoveCategories,MoveTypes, MoveEffects} from '../constants/MoveConstants.js';

const moveSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: true,
        trim: true
    },
    descrizione: {
        type: String,
        trim: true,
        default: ''
    },
    categoria: {
        type: String,
        required: true,
        enum: Object.values(MoveCategories)
    },
    tipo: {
        type: String,
        enum: Object.values(CardTypes),
        required: function () {
            return this.categoria === 'Comune';
        }
    },
    tipologia: {
        type: String,
        required: true,
        enum: Object.values(MoveTypes)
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
        enum: Object.values(MoveEffects),
        required: function() {
            return this.tipologia === 'Effetto';
        }
    }
});

moveSchema.pre('validate', function () {

    if (this.tipologia === MoveTypes.DANNO) {
        if (this.sideEffect != null) {
            this.invalidate(
                'sideEffect',
                'Una mossa di danno non può avere un effetto speciale'
            );
        }
    }

    if (this.tipologia === MoveTypes.EFFETTO) {
        if (this.danno != null) {
            this.invalidate(
                'danno',
                'Una mossa di effetto non può avere un valore di danno'
            );
        }
    }
});


//Consente una sola mossa comune per ogni tipo
moveSchema.index(
    { tipo: 1 },
    {
        unique: true,
        partialFilterExpression: { categoria: MoveCategories.COMUNE}
    }
);

export default mongoose.model('Move', moveSchema);