import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';


const port = process.env.PORT;
const app = express();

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