import 'dotenv/config';

import mongoose from 'mongoose';

import { createInterface } from 'node:readline/promises';

import CardService from '../services/CardService.js';

import Battle from '../battle/Battle.js';

import BattleEngine from '../battle/BattleEngine.js';

import { BattleState } from '../battle/BattleState.js';


function printBattleState(battle) {

    console.log('\n================================');

    console.log(`TURNO ${battle.turnNumber}`);

    console.log('================================');

    for (const player of battle.players) {

        console.log(
            `${player.username} - ${player.card.nome}`
        );

        console.log(
            `HP: ${player.card.hp}/${player.card.maxHp}`
        );

        if (player.card.commonMoveBlockedTurns > 0) {

            console.log('Mossa comune bloccata');
        }

        console.log('--------------------------------');
    }
}


function printMoves(player) {

    console.log('\nMosse disponibili:');

    player.card.moves.forEach((move, index) => {

        console.log(`\n${index + 1}. ${move.nome}`);

        console.log(`   Categoria: ${move.categoria}`);

        console.log(`   Tipologia: ${move.tipologia}`);

        if (move.danno != null) {

            console.log(`   Danno base: ${move.danno}`);
        }

        if (move.descrizione) {

            console.log(`   ${move.descrizione}`);
        }
    });
}


async function simulateBattle() {

    const readline = createInterface({

        input: process.stdin,

        output: process.stdout
    });

    try {

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Connessione al database riuscita');


        // Recupero delle carte

        const cards = await CardService.getAllCards();

        const angelo = cards.find(
            card => card.nome === 'Angelo'
        );

        const toty = cards.find(
            card => card.nome === 'Toty'
        );

        if (!angelo || !toty) {

            throw new Error(
                'Angelo o Toty non presenti nel database'
            );
        }

        for (const card of [angelo, toty]) {

            if (
                !card.mossaPersonalizzata?._id ||
                !card.mossaComune?._id
            ) {

                throw new Error(
                    `Mosse mancanti per ${card.nome}`
                );
            }
        }

        console.log('Carte recuperate correttamente');


        // Creazione della battaglia

        const battle = new Battle(

            {
                userId: '1',
                username: 'Claudio',
                walletAddress: 'wallet1',
                tokenId: '15',
                card: angelo
            },

            {
                userId: '2',
                username: 'Mario',
                walletAddress: 'wallet2',
                tokenId: '28',
                card: toty
            }
        );

        const engine = new BattleEngine();

        console.log(`\nBattle ID: ${battle.id}`);


        // Simulazione dei depositi NFT

        battle.confirmDeposit('1');

        battle.confirmDeposit('2');

        console.log('Depositi NFT simulati');


        // Lancio della moneta

        const coinResult = battle.tossCoin();

        console.log('\nLANCIO DELLA MONETA');

        console.log(`${coinResult.username} inizia!`);


        // Combattimento

        while (battle.state === BattleState.IN_PROGRESS) {

            printBattleState(battle);

            const player = battle.getCurrentPlayer();

            console.log(`\nÈ il turno di ${player.username}`);

            printMoves(player);

            const answer = await readline.question(
                '\nSeleziona una mossa oppure 0 per arrenderti: '
            );

            const choice = Number(answer.trim());

            if (answer.trim() === '0') {

                battle.surrender(player.userId);

                break;
            }

            if (
                !Number.isInteger(choice) ||
                choice < 1 ||
                choice > player.card.moves.length
            ) {

                console.log('Scelta non valida');

                continue;
            }

            const move = player.card.moves[choice - 1];

            try {

                const result = engine.executeMove(
                    battle,
                    player.userId,
                    String(move._id)
                );

                console.log('\nRISULTATO DELLA MOSSA');

                console.log(result.action);

            } catch (error) {

                console.log(
                    `Mossa non eseguita: ${error.message}`
                );
            }
        }


        // Risultato finale

        const result = battle.getResult();

        console.log('\n================================');

        console.log('PARTITA TERMINATA');

        console.log('================================');

        console.log(`Motivo: ${result.reason}`);

        console.log(`Turno finale: ${result.totalTurns}`);

        console.log('\nVITTORIA');

        console.log(result.winner.username);

        console.log(result.winner.card.nome);

        console.log(
            `HP: ${result.winner.card.hp}/${result.winner.card.maxHp}`
        );

        console.log('\nSCONFITTA');

        console.log(result.loser.username);

        console.log(result.loser.card.nome);

        console.log(
            `HP: ${result.loser.card.hp}/${result.loser.card.maxHp}`
        );

        console.log('\nNFT da trasferire (simulazione):');

        console.log(
            `Token ID ${result.loser.tokenId} → ${result.winner.username}`
        );

    } catch (error) {

        console.error('Errore durante la simulazione:', error);

        process.exitCode = 1;

    } finally {

        readline.close();

        await mongoose.disconnect();

        console.log('\nConnessione al database chiusa');
    }
}


simulateBattle();