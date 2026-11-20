import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem('token'));
    const navigate = useNavigate();

    // Funzione per effettuare il login (salva il token)
    const login = (newToken) => {
        localStorage.setItem('token', newToken);
        setToken(newToken);
    };

    // Funzione per il logout (rimuove il token)
    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        navigate('/'); // Riporta al login
    };

    // Controllo di sicurezza: se il token sparisce, sloggia
    useEffect(() => {
        if (!token && window.location.pathname !== '/' && window.location.pathname !== '/register') {
            navigate('/');
        }
    }, [token, navigate]);

    return (
        <AuthContext.Provider value={{ token, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

// Hook personalizzato per usare il context più facilmente
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth deve essere usato dentro un AuthProvider');
    }
    return context;
}