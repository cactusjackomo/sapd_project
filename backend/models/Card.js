const mongoose = require('mongoose');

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
    mossa: {
        type: String,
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

module.exports = mongoose.model('Card', cardSchema);