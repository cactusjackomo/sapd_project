import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema({
    nomeUtente: {
        type: String,
        required: [true, 'Il nome utente è obbligatorio'],
        unique: true,
        trim: true
    },
    email: {
        type: String,
        required: [true, "L'email è obbligatoria"],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/\S+@\S+\.\S+/, 'Inserisci un indirizzo email valido']
    },
    password: {
        type: String,
        required: [true, 'La password è obbligatoria'],
        minlength: [6, 'La password deve essere lunga almeno 6 caratteri'],
        select: false
    },
    cartePossedute: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Card'
    }]
}, {
    timestamps: true
});

export default mongoose.model('Account', accountSchema);