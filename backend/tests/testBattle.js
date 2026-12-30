import dotenv from 'dotenv';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';

import CardService from '../services/CardService.js';
import BattleCard from '../battle/BattleCard.js';
import BattleEngine from '../battle/BattleEngine.js';

dotenv.config();

async function testBattle() {

    try {

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Connesso al database');

        const cards = await CardService.getAllCards();

        const toty = cards.find(card => card.nome === 'Toty');
        const demaso = cards.find(card => card.nome === 'De Maso');

        if (!toty || !demaso) {
            throw new Error('Carte non trovate');
        }

        const player1 = new BattleCard(structuredClone(toty));
        const player2 = new BattleCard(structuredClone(demaso));

        const engine = new BattleEngine();

        const personale = player1.moves.find(
            move => move.categoria === 'Personalizzata'
        );

        const comune = player1.moves.find(
            move => move.categoria === 'Comune'
        );

        // TEST 1 - Identificativi

        console.log('\n===== TEST 1: IDENTIFICATIVI =====');

        assert.notEqual(personale._id, comune._id);

        console.log('TEST SUPERATO: ID distinti');


        // TEST 2 - Selezione mossa personalizzata

        console.log('\n===== TEST 2: MOSSA PERSONALIZZATA =====');

        const mossaPersonale = engine.getMove(
            player1,
            personale._id
        );

        console.log(mossaPersonale);

        assert.equal(mossaPersonale.categoria, 'Personalizzata');
        assert.equal(mossaPersonale.tipologia, 'Danno');

        console.log('TEST SUPERATO');


        // TEST 3 - Selezione mossa comune

        console.log('\n===== TEST 3: MOSSA COMUNE =====');

        const mossaComune = engine.getMove(
            player1,
            comune._id
        );

        console.log(mossaComune);

        assert.equal(mossaComune.categoria, 'Comune');
        assert.equal(mossaComune.tipologia, 'Effetto');
        assert.equal(mossaComune.sideEffect, 'LUCKY_WHEEL');

        console.log('TEST SUPERATO');


        // TEST 4 - Esecuzione mossa personalizzata

        console.log('\n===== TEST 4: DANNO PERSONALIZZATO =====');

        const hpPrima = player2.hp;

        const risultatoDanno = engine.strategies[
            mossaPersonale.tipologia
        ].execute(
            player1,
            player2,
            mossaPersonale
        );

        console.log('HP prima:', hpPrima);
        console.log('HP dopo:', player2.hp);
        console.log('Danno inflitto:', hpPrima - player2.hp);
        console.log('Risultato:', risultatoDanno);

        assert.equal(
            player2.hp,
            Math.max(0, hpPrima - mossaPersonale.danno)
        );

        console.log('TEST SUPERATO');


        // TEST 5 - Ruota della fortuna

        console.log('\n===== TEST 5: RUOTA DELLA FORTUNA =====');

        // Ripristino degli HP per isolare il test
        player2.hp = player2.maxHp;

        const hpPrimaRuota = player2.hp;

        const risultatoRuota = engine.strategies[
            mossaComune.tipologia
        ].execute(
            player1,
            player2,
            mossaComune
        );

        const dannoRuota = hpPrimaRuota - player2.hp;

        console.log('HP prima:', hpPrimaRuota);
        console.log('HP dopo:', player2.hp);
        console.log('Danno inflitto:', dannoRuota);
        console.log('Risultato:', risultatoRuota);

        assert.ok(
            dannoRuota === 0 ||
            dannoRuota === Math.min(
                hpPrimaRuota,
                mossaPersonale.danno * 2
            )
        );

        console.log('TEST SUPERATO');

        console.log('\n===== TUTTI I TEST SUPERATI =====');

    } catch (error) {

        console.error('\nTEST FALLITO:', error);
        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
        console.log('Connessione al database chiusa');

    }
}

testBattle();