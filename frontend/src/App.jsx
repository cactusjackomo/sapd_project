import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import MatchMakingLoader from './pages/MatchMakingLoader';
import Packs from './pages/Packs';
import SocketConnector from './components/SocketConnector';
import Battle from './pages/Battle';
import SelectCard from './pages/SelectCard';

function App() {
    return (
        <>
            <SocketConnector />

            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/home" element={<Home />} />
                <Route path="/packs" element={<Packs />} />
                <Route path="/select-card" element={<SelectCard />} />
                <Route path="/loader" element={<MatchMakingLoader />} />
                <Route path="/battle/:battleId" element={<Battle />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
}

export default App;