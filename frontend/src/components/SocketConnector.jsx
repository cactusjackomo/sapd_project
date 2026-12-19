import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { connectSocket, disconnectSocket } from '../socket.js';

export default function SocketConnector() {
    const { token } = useAuth();

    useEffect(() => {
        if (token) connectSocket(token);
        else disconnectSocket();
    }, [token]);

    return null;
}