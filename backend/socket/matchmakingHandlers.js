import { matchmakingManager } from '../battle/instances.js';
import { buildPlayer } from '../services/battlePlayerService.js';
import ErroreGiocatore from '../utils/ErroreGiocatore.js';
import { annullaAttesaDepositi, registerBattleSession } from './battleHandlers.js';

// Numero dell'ultima ricerca di ogni giocatore: serve a scartare le ricerche annullate
// mentre il server stava ancora verificando la carta sulla blockchain
const ricerche = new Map();

const cartaPubblica = (carta) => ({
    nome: carta.nome,
    tipo: carta.tipo,
    hp: carta.maxHp,
    immagine: carta.immagine
});

function annullaRicerca(userId) {
    ricerche.set(userId, (ricerche.get(userId) ?? 0) + 1);
    matchmakingManager.leaveQueue(userId);
}

// Accoppia i giocatori in coda e li avvisa
function annunciaPartite(io) {
    try {
        let sessione;
        while ((sessione = matchmakingManager.tryMatch()) !== null) {
            const { battle } = sessione;
            registerBattleSession(io, sessione);

            io.in(battle.players.map((g) => `user:${g.userId}`)).socketsJoin(`battle:${battle.id}`);

            for (const giocatore of battle.players) {
                const avversario = battle.getOpponent(giocatore.userId);
                io.to(`user:${giocatore.userId}`).emit('match:found', {
                    battleId: battle.id,
                    you: { username: giocatore.username, card: cartaPubblica(giocatore.card) },
                    opponent: { username: avversario.username, card: cartaPubblica(avversario.card) }
                });
            }
        }
    } catch (error) {
        console.error('Errore durante il matchmaking:', error.message);
    }
}

export function registerMatchmakingHandlers(io, socket) {
    const { userId } = socket.data;

    socket.on('matchmaking:join', async (payload, ack) => {
        const rispondi = typeof ack === 'function' ? ack : () => {};
        const numero = (ricerche.get(userId) ?? 0) + 1;
        ricerche.set(userId, numero);

        try {
            const giocatore = await buildPlayer(userId, payload?.tokenId);

            // nel frattempo il giocatore ha annullato o ha fatto una nuova richiesta
            if (ricerche.get(userId) !== numero) return rispondi({ ok: false, cancelled: true });

            matchmakingManager.leaveQueue(userId); // cambio carta o richiesta ripetuta
            try {
                matchmakingManager.joinQueue(giocatore);
            } catch (error) {
                throw new ErroreGiocatore(error.message);
            }

            rispondi({ ok: true });
            annunciaPartite(io);
        } catch (error) {
            const visibile = error instanceof ErroreGiocatore;
            if (!visibile) console.error('Errore ricerca partita:', error.message);
            rispondi({ ok: false, message: visibile ? error.message : 'Errore del server' });
        }
    });

    socket.on('matchmaking:cancel', (_payload, ack) => {
        annullaRicerca(userId);
        annullaAttesaDepositi(io, userId);
        if (typeof ack === 'function') ack({ ok: true });
    });

    // Chiusa l'ultima scheda: si esce dalla coda
    socket.on('disconnect', async () => {
        const rimasti = await io.in(`user:${userId}`).fetchSockets();
        if (rimasti.length === 0) annullaRicerca(userId);
    });
}