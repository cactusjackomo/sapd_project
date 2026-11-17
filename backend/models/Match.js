import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
    matchIdOnChain: {
        type: String,
        required: true,
        unique: true
    },
    player1: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Account',
        required: true
    },
    player2: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Account',
        required: true
    },
    card1: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Card',
        required: true
    },
    card2: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Card',
        required: true
    },
    status: {
        type: String,
        enum: ['WAITING_DEPOSIT', 'IN_PROGRESS', 'FINISHED', 'CANCELLED'],
        default: 'WAITING_DEPOSIT'
    },
    currentTurn: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Account',
        default: null
    },
    winner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Account',
        default: null
    },
    turnsLog: [{
        player: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
        moveName: String,
        damageDealt: Number,
        timestamp: { type: Date, default: Date.now }
    }]
}, {
    timestamps: true
});

export default mongoose.model('Match', matchSchema);