import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let tokenCorrente = null;

export const socket = io(API_URL, {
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