import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { socket, connectSocket, disconnectSocket } from '../socket.js';

export default function SocketConnector() {
    const { token, refreshAccessToken } = useAuth();

    // Token scaduto (es. dopo un riavvio del server): se ne chiede uno nuovo per ricollegarsi
    useEffect(() => {
        const onErrore = (errore) => {
            if (errore.message === 'Non autorizzato') refreshAccessToken();
        };
        socket.on('connect_error', onErrore);
        return () => socket.off('connect_error', onErrore);
    }, [refreshAccessToken]);

    useEffect(() => {
        if (token) connectSocket(token);
        else disconnectSocket();
    }, [token]);

    return null;
}