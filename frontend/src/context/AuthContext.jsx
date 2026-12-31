// context/AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '');
const AUTH_URL = `${API_URL}/api/auth`;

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
            // Dopo un ricaricamento i dati utente vanno richiesti di nuovo
            const me = await fetch(`${AUTH_URL}/me`, {
                headers: { Authorization: `Bearer ${data.accessToken}` },
            });
            if (!me.ok) throw new Error('Utente non disponibile');
            const { user: datiUtente } = await me.json();
            setUser(datiUtente);
            setToken(data.accessToken);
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

    // Da chiamare dopo login/registrazione con la risposta del backend
    const login = useCallback((accessToken, userData) => {
        setToken(accessToken);
        setUser(userData);
    }, []);

    const logout = useCallback(async () => {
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
    }, [navigate]);

    // fetch con access token; evita di inviare "Bearer null" e rinnova se scaduto
    const authFetch = useCallback(async (url, options = {}) => {
        let activeToken = token;

        if (!activeToken) {
            activeToken = await refreshAccessToken();
            if (!activeToken) {
                return new Response(JSON.stringify({ message: 'Non autenticato' }), {
                    status: 401,
                    headers: { 'Content-Type': 'application/json' },
                });
            }
        }

        const doFetch = (t) =>
            fetch(url, {
                ...options,
                credentials: 'include',
                headers: {
                    ...options.headers,
                    Authorization: `Bearer ${t}`,
                },
            });

        let res = await doFetch(activeToken);
        if (res.status === 401) {
            const newToken = await refreshAccessToken();
            if (!newToken) return res;
            res = await doFetch(newToken);
        }
        return res;
    }, [token, refreshAccessToken]);

    // Se, finito il controllo iniziale, non c'è token: torna al login
    useEffect(() => {
        if (loading) return;
        const publicPaths = ['/'];
        if (!token && !publicPaths.includes(window.location.pathname)) {
            navigate('/');
        }
    }, [token, loading, navigate]);

    // Fa logout solo se l'utente cambia davvero wallet su MetaMask
    useEffect(() => {
        if (!window.ethereum) return;
        const onChange = (accounts) => {
            if (!accounts || accounts.length === 0) return;
            const currentWallet = user?.walletAddress?.toLowerCase();
            if (currentWallet && accounts[0].toLowerCase() !== currentWallet) {
                logout();
            }
        };
        window.ethereum.on('accountsChanged', onChange);
        return () => window.ethereum.removeListener('accountsChanged', onChange);
    }, [logout, user?.walletAddress]);

    return (
        <AuthContext.Provider value={{ token, user, loading, login, logout, authFetch, refreshAccessToken }}>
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
