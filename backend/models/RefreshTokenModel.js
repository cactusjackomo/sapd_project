import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema({
    token: {
        type: String,
        required: true,
        unique: true,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Account',
        required: true
    },
    Data: {
        type: Date,
        default: Date.now
    }
})

export default mongoose.model('RefreshToken', refreshTokenSchema);