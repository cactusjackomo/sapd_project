import mongoose from 'mongoose';

const packSchema = new mongoose.Schema({
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    slot: { type: String, required: true }, // "welcome" oppure l'ora del drop
    opened: { type: Boolean, default: false },
    card: { type: mongoose.Schema.Types.ObjectId, ref: 'Card' },
    mintTxHash: { type: String },
    tokenId: { type: String }
}, { timestamps: true });

packSchema.index({ account: 1, slot: 1 }, { unique: true });

export default mongoose.model('Pack', packSchema);
