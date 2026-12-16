import 'dotenv/config';
import mongoose from 'mongoose';

import Move from '../models/MoveModel.js';
import { CardTypes } from '../constants/CardTypes.js';
import {MoveCategories, MoveTypes, MoveEffects} from '../constants/MoveConstants.js';

const commonMoves = [
    {
        nome: 'Cura totale',
        descrizione: 'Ripristina tutti gli HP. Utilizzabile una volta.',
        categoria: MoveCategories.COMUNE,
        tipo: CardTypes.BRUCOLI,
        tipologia: MoveTypes.EFFETTO,
        sideEffect: MoveEffects.FULL_HEAL
    },
    {
        nome: 'Mezza cura',
        descrizione: 'Recupera metà degli HP massimi. Utilizzabile due volte.',
        categoria: MoveCategories.COMUNE,
        tipo: CardTypes.MENSA,
        tipologia: MoveTypes.EFFETTO,
        sideEffect: MoveEffects.HALF_HEAL
    },
    {
        nome: 'Blocco',
        descrizione: 'Blocca la mossa comune avversaria per un turno.',
        categoria: MoveCategories.COMUNE,
        tipo: CardTypes.CORSO_L,
        tipologia: MoveTypes.EFFETTO,
        sideEffect: MoveEffects.BLOCK_COMMON_MOVE
    },
    {
        nome: 'Ruota della fortuna',
        descrizione: '70% di successo con danno doppio, 30% di fallimento.',
        categoria: MoveCategories.COMUNE,
        tipo: CardTypes.CREATORI,
        tipologia: MoveTypes.EFFETTO,
        sideEffect: MoveEffects.LUCKY_WHEEL
    }
];

async function seedCommonMoves() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Database connesso:', mongoose.connection.name);

        await Move.init();

        for (const move of commonMoves) {

            const existingMove = await Move.findOne({
                tipo: move.tipo,
                categoria: MoveCategories.COMUNE
            });

            if (existingMove) {
                console.log(`Mossa già presente: ${move.tipo}`);
                continue;
            }

            await Move.create(move);

            console.log(`Mossa inserita: ${move.nome}`);
        }

        console.log('Seeding completato');

    } catch (error) {
        console.error('Errore durante il seeding:', error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
}

seedCommonMoves();