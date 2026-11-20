import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';


const port = process.env.PORT || 3000;
const app = express();

if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET mancante nel file .env');
    process.exit(1);
}

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/auth', authRoutes);

mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('Connesso al Database');
        app.listen(port, () => {
            console.log(`Server avviato sulla porta ${port}`);
        });
    })
    .catch((error) => {
        console.error('Errore di connessione al Database:', error.message);
        process.exit(1);
    });