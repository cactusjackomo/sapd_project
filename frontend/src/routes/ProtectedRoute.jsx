
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute() {
    const { token, loading } = useAuth();

    if (loading) {
        return null;
    }

    return token ? <Outlet /> : <Navigate to="/" replace />;
}
