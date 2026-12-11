import mongoose from 'mongoose';

const walletNonceSchema = new mongoose.Schema({
    address: { type: String, required: true, unique: true, lowercase: true },
    nonce: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: '5m' } // si cancella da solo dopo 5 minuti
});

export default mongoose.model('WalletNonce', walletNonceSchema);