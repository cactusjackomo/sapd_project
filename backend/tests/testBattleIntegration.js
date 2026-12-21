import dotenv from 'dotenv';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';

import CardService from '../services/CardService.js';
import Battle from '../battle/Battle.js';
import BattleSession from '../battle/BattleSession.js';

dotenv.config();

async function testBattleIntegration() {

    let session;

    try {

        // Usa la stessa variabile d'ambiente
        // del precedente testBattle.js
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Connesso al database');

        const cards = await CardService.getAllCards();

        const toty = cards.find(card => card.nome === 'Toty');
        const demaso = cards.find(card => card.nome === 'De Maso');

        assert.ok(toty, 'Carta Toty non trovata');
        assert.ok(demaso, 'Carta De Maso non trovata');


        // TEST 1 - Creazione battaglia

        console.log('\n===== TEST 1: CREAZIONE BATTAGLIA =====');

        const battle = new Battle(
            {
                userId: 'player1',
                username: 'Toty',
                walletAddress: 'test-wallet-1',
                tokenId: '1',
                card: structuredClone(toty)
            },
            {
                userId: 'player2',
                username: 'De Maso',
                walletAddress: 'test-wallet-2',
                tokenId: '2',
                card: structuredClone(demaso)
            }
        );

        assert.equal(battle.players.length, 2);

        console.log('Battle ID:', battle.id);
        console.log('Stato:', battle.state);
        console.log('TEST SUPERATO');


        // TEST 2 - Conferma depositi

        console.log('\n===== TEST 2: DEPOSITI =====');

        battle.confirmDeposit('player1');
        battle.confirmDeposit('player2');

        assert.equal(battle.areBothDeposited(), true);

        console.log('Stato:', battle.state);
        console.log('TEST SUPERATO');


        // TEST 3 - Avvio sessione

        console.log('\n===== TEST 3: AVVIO SESSIONE =====');

        session = new BattleSession(battle, 60000);

        const startResult = session.start();

        console.log('Risultato:', startResult);

        assert.equal(battle.turnNumber, 1);
        assert.ok(battle.currentPlayerId);

        console.log('TEST SUPERATO');


        // Individuazione dei giocatori

        const attacker = battle.getCurrentPlayer();

        const defender = battle.getOpponent(
            attacker.userId
        );

        const personale = attacker.card.moves.find(
            move => move.categoria === 'Personalizzata'
        );

        const comune = attacker.card.moves.find(
            move => move.categoria === 'Comune'
        );

        console.log('\nPrimo giocatore:', attacker.username);
        console.log('Secondo giocatore:', defender.username);


        // TEST 4 - Tentativo fuori turno

        console.log('\n===== TEST 4: TURNO NON VALIDO =====');

        const mossaDifensore = defender.card.moves.find(
            move => move.categoria === 'Personalizzata'
        );

        assert.throws(
            () => session.executeMove(
                defender.userId,
                mossaDifensore._id,
                battle.turnNumber
            ),
            /Non è il tuo turno/
        );

        console.log('TEST SUPERATO');


        // TEST 5 - Mossa personalizzata

        console.log('\n===== TEST 5: MOSSA PERSONALIZZATA =====');

        const hpPrima = defender.card.hp;

        const risultato = session.executeMove(
            attacker.userId,
            personale._id,
            battle.turnNumber
        );

        console.log('Risultato:', risultato.action);
        console.log('HP prima:', hpPrima);
        console.log('HP dopo:', defender.card.hp);

        assert.equal(risultato.action.type, 'DAMAGE');
        assert.equal(risultato.action.move, personale.nome);

        assert.equal(
            defender.card.hp,
            Math.max(0, hpPrima - personale.danno)
        );

        console.log('TEST SUPERATO');


        // TEST 6 - Alternanza dei turni

        console.log('\n===== TEST 6: ALTERNANZA TURNI =====');

        assert.equal(
            battle.currentPlayerId,
            defender.userId
        );

        assert.equal(battle.turnNumber, 2);

        console.log('Giocatore di turno:', defender.username);
        console.log('Turno:', battle.turnNumber);
        console.log('TEST SUPERATO');


        // TEST 7 - Numero turno obsoleto

        console.log('\n===== TEST 7: TURNO OBSOLETO =====');

        assert.throws(
            () => session.executeMove(
                defender.userId,
                mossaDifensore._id,
                1
            ),
            /Il turno non è più valido/
        );

        console.log('TEST SUPERATO');


        // TEST 8 - Contrattacco

        console.log('\n===== TEST 8: CONTRATTACCO =====');

        const contrattacco = session.executeMove(
            defender.userId,
            mossaDifensore._id,
            battle.turnNumber
        );

        console.log('Risultato:', contrattacco.action);

        assert.equal(
            battle.currentPlayerId,
            attacker.userId
        );

        assert.equal(battle.turnNumber, 3);

        console.log('TEST SUPERATO');


        // TEST 9 - Mossa comune

        console.log('\n===== TEST 9: MOSSA COMUNE =====');

        const hpPrimaRuota = defender.card.hp;

        const ruota = session.executeMove(
            attacker.userId,
            comune._id,
            battle.turnNumber
        );

        const dannoRuota = hpPrimaRuota - defender.card.hp;

        console.log('Risultato:', ruota.action);
        console.log('HP prima:', hpPrimaRuota);
        console.log('HP dopo:', defender.card.hp);
        console.log('Danno inflitto:', dannoRuota);

        assert.equal(ruota.action.type, 'EFFECT');
        assert.equal(ruota.action.move, comune.nome);
        assert.equal(ruota.action.effect, 'LUCKY_WHEEL');

        assert.ok(
            dannoRuota === 0 ||
            dannoRuota === Math.min(
                hpPrimaRuota,
                personale.danno * 2
            )
        );

        console.log('TEST SUPERATO');


        // TEST 10 - Vincitore

        console.log('\n===== TEST 10: VINCITORE =====');

        // Portiamo il prossimo avversario a 1 HP
        // per verificare il knockout.

        if (!battle.isConcluded()) {

            const finalAttacker = battle.getCurrentPlayer();

            const finalDefender = battle.getOpponent(
                finalAttacker.userId
            );

            finalDefender.card.hp = 1;

            const finalMove = finalAttacker.card.moves.find(
                move => move.categoria === 'Personalizzata'
            );

            const finalResult = session.executeMove(
                finalAttacker.userId,
                finalMove._id,
                battle.turnNumber
            );

            assert.ok(finalResult.battleResult);

            assert.equal(
                battle.winnerId,
                finalAttacker.userId
            );
        }

        assert.equal(battle.isConcluded(), true);

        console.log('Vincitore:', battle.winnerId);
        console.log('Sconfitto:', battle.loserId);
        console.log('Stato finale:', battle.state);
        console.log('TEST SUPERATO');


        console.log('\n===================================');
        console.log('TUTTI I TEST DI INTEGRAZIONE SUPERATI');
        console.log('===================================');

    } catch (error) {

        console.error('\nTEST FALLITO:', error);
        process.exitCode = 1;

    } finally {

        session?.stop();

        await mongoose.disconnect();

        console.log('Connessione al database chiusa');
    }
}

testBattleIntegration();