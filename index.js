import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import 'dotenv/config';

//Importazione dei router
import authRoutes from './backend/routes/authRoutes.js';

const port = process.env.PORT;
const app = express();

app.use(express.json())
app.use(express.urlencoded({extended: true})); //Per parsare il body delle richieste URL-encoded
app.use(cookieParser()); //Per parsare i cookie

//Connessione a mongoDB
mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection;

//Server in ascolto
db.once('open', () => {
    console.log('Connesso al Database');
    app.listen(port, () => {
        console.log(`Server avviato sulla porta ${port}`);
    });
});