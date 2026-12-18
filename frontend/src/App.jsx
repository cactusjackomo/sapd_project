import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import MatchMakingLoader from './pages/MatchMakingLoader';
import Packs from './pages/Packs';

function App() {
    return (
        <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/home" element={<Home />} />
            <Route path="/packs" element={<Packs />} />
            <Route path="/select-card" element={<Home battleSelection />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/loader" element={<MatchMakingLoader />} />
        </Routes>
    );
}

export default App;