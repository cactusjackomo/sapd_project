import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';

const port = process.env.PORT || 3000;
const app = express();

// Controllo dei segreti usati davvero dal controller
if (!process.env.ACCESS_TOKEN || !process.env.REFRESH_ACCESS_TOKEN) {
    console.error('ACCESS_TOKEN o REFRESH_ACCESS_TOKEN mancanti nel file .env');
    process.exit(1);
}

app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true               // era questo a mancare
}));
app.use(express.json());
app.use(cookieParser());            // prima delle routes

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