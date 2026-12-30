import 'dotenv/config';
import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';

import Card from '../models/CardModel.js';
import Move from '../models/MoveModel.js';

import { CardsData } from '../data/CardsData.js';
import { CardTypes } from '../constants/CardTypes.js';
import { MoveCategories } from '../constants/MoveConstants.js';

async function seedCards() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connessione al database riuscita');

        for (const cardData of CardsData) {
            // 1. Lettura dei metadati NFT
            const metadataPath = new URL(
                `../../metadata/${cardData.metadataFile}`,
                import.meta.url
            );

            const content = await readFile(metadataPath, 'utf8');
            const metadata = JSON.parse(content);

            // 2. Estrazione delle informazioni
            const nome = metadata.name;
            const immagine = metadata.image;
            const tokenUri = cardData.tokenUri;

            const tipo = metadata.attributes.find(
                (attribute) => attribute.trait_type === 'Tipo'
            )?.value;

            console.log('Personaggio:', nome);
            console.log('Tipo recuperato:', JSON.stringify(tipo));
            console.log('Tipi consentiti:', Object.values(CardTypes));

            if (!Object.values(CardTypes).includes(tipo)) {
                throw new Error(`Tipo non valido per ${nome}`);
            }

            // 3. Verifica esistenza della carta (e allinea tokenUri se mancava)
            const existingCard = await Card.findOne({ nome, tipo });
            if (existingCard) {
                if (tokenUri && existingCard.tokenUri !== tokenUri) {
                    existingCard.tokenUri = tokenUri;
                    await existingCard.save();
                    console.log(`Aggiornato tokenUri per: ${nome}`);
                } else {
                    console.log(`Carta già presente: ${nome}`);
                }
                continue;
            }

            // 4. Verifica esistenza della mossa comune
            const commonMove = await Move.findOne({
                tipo,
                categoria: MoveCategories.COMUNE
            });

            if (!commonMove) {
                throw new Error(`Mossa comune mancante per ${tipo}`);
            }

            // 5. Recupero o creazione della mossa personalizzata
            let personalMove = await Move.findOne({
                nome: cardData.mossaPersonalizzata.nome,
                tipo,
                categoria: MoveCategories.PERSONALIZZATA
            });

            if (!personalMove) {
                personalMove = await Move.create({
                    ...cardData.mossaPersonalizzata,
                    categoria: MoveCategories.PERSONALIZZATA,
                    tipo
                });
            }

            // 6. Creazione della carta
            const card = await Card.create({
                nome,
                tipo,
                immagine,
                tokenUri,
                hp: cardData.hp,
                mossaPersonalizzata: personalMove._id
            });

            console.log(`Carta inserita: ${card.nome}`);
        }

        console.log('Seeding completato');
    } catch (error) {
        console.error('Errore durante il seeding:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
        console.log('Connessione al database chiusa');
    }
}

seedCards();
