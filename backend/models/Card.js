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
    mosse: {
        type: [{
            _id: false,
            nome: { type: String, required: true, trim: true },
            danno: { type: Number, required: true, min: [1, 'Il danno minimo è 1'], max: 999 }
        }],
        validate: {
            validator: (valori) => valori.length === 2,
            message: 'Ogni carta deve avere esattamente 2 mosse'
        }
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

export default mongoose.model('Card', cardSchema);
