import { io } from 'socket.io-client';

// Il WebSocket si collega direttamente al backend: Vercel non lo inoltra
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

let tokenCorrente = null;

export const socket = io(SOCKET_URL, {
    autoConnect: false,
    auth: (callback) => callback({ token: tokenCorrente })
});

export function connectSocket(token) {
    tokenCorrente = token;
    if (!socket.connected) socket.connect();
}

export function disconnectSocket() {
    tokenCorrente = null;
    socket.disconnect();
}