import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { registerMatchmakingHandlers } from './matchmakingHandlers.js';
import { registerBattleHandlers } from './battleHandlers.js';
import { assertEscrowConfig } from '../services/escrowService.js';

export function createSocketServer(httpServer, corsOptions) {
    // Si rifiuta di partire se il deposito simulato è attivo in produzione
    assertEscrowConfig();

    const io = new Server(httpServer, { cors: corsOptions });

    // Chi non ha un token valido non riesce nemmeno a connettersi
    io.use((socket, next) => {
        try {
            const decoded = jwt.verify(
                socket.handshake.auth?.token,
                process.env.ACCESS_TOKEN,
                { algorithms: ['HS256'] }
            );
            socket.data.userId = String(decoded.id);
            next();
        } catch {
            next(new Error('Non autorizzato'));
        }
    });

    io.on('connection', (socket) => {
        const { userId } = socket.data;
        socket.join(`user:${userId}`); // stanza personale: serve per scrivere a un giocatore
        console.log(`Socket connesso: ${userId}`);

        registerMatchmakingHandlers(io, socket);
        registerBattleHandlers(io, socket);

        socket.on('disconnect', (reason) => {
            console.log(`Socket disconnesso: ${userId} (${reason})`);
        });
    });

    return io;
}