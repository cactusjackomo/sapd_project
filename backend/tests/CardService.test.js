import mongoose from 'mongoose';
import dotenv from 'dotenv';
import CardService from '../services/CardService.js';

dotenv.config();

async function testCardService() {

    try {

        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Host:', mongoose.connection.host);
        console.log('Database:', mongoose.connection.name);

        const collections = await mongoose.connection.db
            .listCollections()
            .toArray();

        console.log('Collezioni:', collections.map(c => c.name));

        console.log('Connessione al database riuscita');

        const cardCount = await mongoose.connection.db
    .collection('cards')
    .countDocuments();

const moveCount = await mongoose.connection.db
    .collection('moves')
    .countDocuments();

console.log('Carte presenti nel database:', cardCount);
console.log('Mosse presenti nel database:', moveCount);

        const cards = await CardService.getAllCards();

        console.log(`Carte trovate: ${cards.length}`);

        for (const card of cards) {

            console.log('\n-------------------------');
            console.log('Nome:', card.nome);
            console.log('Tipo:', card.tipo);
            console.log('HP:', card.hp);

            console.log('Mossa personalizzata:');
            console.log(card.mossaPersonalizzata);

            console.log('Mossa comune:');
            console.log(card.mossaComune);

        }

    } catch (error) {

        console.error('Errore durante il test:', error.message);

    } finally {

        await mongoose.disconnect();

        console.log('Connessione al database chiusa');
    }
}

testCardService();