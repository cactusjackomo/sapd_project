import mongoose from 'mongoose';
import { CardTypes } from '../constants/CardTypes.js';
import { MoveCategories } from '../constants/MoveConstants.js';

const cardSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: [true, 'Il nome della carta è obbligatorio'],
        trim: true
    },
    tipo: {
        type: String,
        required: true,
        enum: Object.values(CardTypes)
    },
    mossaPersonalizzata: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Move',
        required: true,
        validate: {
            validator: async function (moveId) {
                const move = await mongoose.model('Move').findById(moveId);
                return move !== null && move.categoria === MoveCategories.PERSONALIZZATA;
            },
            message: 'La carta deve essere associata a una mossa personalizzata valida'
        }
    },
    immagine: {
        type: String,
        required: false
    },
    tokenUri: {
        type: String,
        required: false
    },
    hp: {
        type: Number,
        required: true,
        min: [1, 'Gli HP non possono essere minori di 1'],
        max: [999, 'Gli HP non possono superare 999']
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Associazione automatica della mossa comune in base al tipo
cardSchema.virtual('mossaComune', {
    ref: 'Move',
    localField: 'tipo',
    foreignField: 'tipo',
    justOne: true,
    match: { categoria: MoveCategories.COMUNE }
});

export default mongoose.model('Card', cardSchema);
