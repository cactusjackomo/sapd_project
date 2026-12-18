import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import cardRoutes from './routes/cardRoutes.js';
import cron from 'node-cron';
import { giveHourlyPacks } from './services/packService.js';
import packRoutes from './routes/packRoutes.js';


const port = process.env.PORT || 3000;
const app = express();

// Controllo dei segreti usati davvero dal controller
if (!process.env.ACCESS_TOKEN || !process.env.REFRESH_ACCESS_TOKEN) {
    console.error('ACCESS_TOKEN o REFRESH_ACCESS_TOKEN mancanti nel file .env');
    process.exit(1);
}

const isLocalhostOrigin = (origin) => {
    if (!origin) return true; // richieste senza origin (es. Postman, curl, server-to-server)
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
};

app.use(cors({
    origin: (origin, callback) => {
        if (isLocalhostOrigin(origin)) {
            callback(null, true);
        } else {
            callback(new Error(`Origine non consentita da CORS: ${origin}`));
        }
    },
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());            // prima delle routes

app.use('/api/auth', authRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/packs', packRoutes);

mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('Connesso al Database');
        // allo scattare di ogni ora (o di ogni minuto in modalità prova), un pacchetto a tutti
        const orario = process.env.PACK_DROP_EVERY_MINUTE === 'true' ? '* * * * *' : '0 * * * *';
        cron.schedule(orario, () => giveHourlyPacks().catch(console.error));
        app.listen(port, () => {
            console.log(`Server avviato sulla porta ${port}`);
        });
    })
    .catch((error) => {
        console.error('Errore di connessione al Database:', error.message);
        process.exit(1);
    });
