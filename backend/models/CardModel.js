import mongoose from 'mongoose';


const cardSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: [true, 'Il nome della carta è obbligatorio'],
        trim: true
    },
    tipo: {
        type: String,
        required: true,
        enum: ['Brucoli', 'Mensa', 'Corso L', 'Creatori']
    },
    mossaPersonalizzata: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Move',
        required: true
    },
    immagine: {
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
    timestamps: true
});


// Associazione automatica della mossa comune in base al tipo
cardSchema.virtual('mossaComune', {
    ref: 'Move',
    localField: 'tipo',
    foreignField: 'tipo',
    justOne: true,
    match: { categoria: 'Comune' }
});

export default mongoose.model('Card', cardSchema);