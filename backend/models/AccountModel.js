import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema({
    walletAddress: { type: String, required: true, unique: true, lowercase: true },
    nomeUtente: { type: String, trim: true },
    cartePossedute: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Card' }]
}, { timestamps: true });

export default mongoose.model('Account', accountSchema);