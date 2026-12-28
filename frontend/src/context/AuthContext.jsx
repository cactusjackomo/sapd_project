// context/AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const AUTH_URL = `${API_URL}/api/auth`; // adatta il prefisso a come monti le routes

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(null);   // access token, solo in memoria
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // Chiede un nuovo access token usando il cookie con il refresh token
    const refreshAccessToken = useCallback(async () => {
        try {
            const res = await fetch(`${AUTH_URL}/refresh`, {
                method: 'POST',
                credentials: 'include', // necessario per inviare il cookie
            });
            if (!res.ok) throw new Error('Refresh fallito');
            const data = await res.json();

            const userRes = await fetch(`${AUTH_URL}/me`, {
                headers: {
                    Authorization: `Bearer ${data.accessToken}`
                },
                credentials: 'include'
            });

            if (!userRes.ok) {
                throw new Error('Recupero utente fallito');
            }

            const userData = await userRes.json();

            setToken(data.accessToken);
            setUser(userData.user);

            return data.accessToken;
        } catch {
            setToken(null);
            setUser(null);
            return null;
        }
    }, []);

    // All'avvio: prova a ripristinare la sessione
    useEffect(() => {
        refreshAccessToken().finally(() => setLoading(false));
    }, [refreshAccessToken]);

    // Salva i dati della sessione dopo l'autenticazione tramite MetaMask
    const login = (accessToken, userData) => {
        setToken(accessToken);
        setUser(userData);
    };

    const logout = async () => {
        try {
            await fetch(`${AUTH_URL}/logout`, {
                method: 'POST',
                credentials: 'include',
            });
        } catch {
            // anche se la richiesta fallisce, puliamo lo stato locale
        }
        setToken(null);
        setUser(null);
        navigate('/');
    };

    // fetch con access token; se scaduto lo rinnova e riprova una volta
    const authFetch = useCallback(async (url, options = {}) => {
        const doFetch = (t) =>
            fetch(url, {
                ...options,
                credentials: 'include',
                headers: { ...options.headers, Authorization: `Bearer ${t}` },
            });

        let res = await doFetch(token);
        if (res.status === 401) {
            const newToken = await refreshAccessToken();
            if (!newToken) return res;
            res = await doFetch(newToken);
        }
        return res;
    }, [token, refreshAccessToken]);



    useEffect(() => {
        if (!window.ethereum) return;
        const onChange = () => logout();
        window.ethereum.on('accountsChanged', onChange);
        return () => window.ethereum.removeListener('accountsChanged', onChange);
    }, [logout]);

    return (
        <AuthContext.Provider value={{ token, user, loading, login, logout, authFetch }}>
            {loading ? null : children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth deve essere usato dentro un AuthProvider');
    }
    return context;
}