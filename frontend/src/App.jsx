import { Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Home from './pages/Home';
import MatchMakingLoader from './pages/MatchMakingLoader';
import Packs from './pages/Packs';
import Battle from './pages/Battle';
import RecuperoCarta from './pages/RecuperoCarta.jsx';
import SelectCard from './pages/SelectCard';
import Info from "./pages/Info.jsx";


import SocketConnector from './components/SocketConnector.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';

function App() {
    return (
        <>
            <SocketConnector />

            <Routes>
                {/*Route pubbliche*/}
                <Route path="/" element={<Login/>}/>

                {/* Route protette */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/home" element={<Home />} />
                    <Route path="/packs" element={<Packs />} />
                    <Route path="/select-card" element={<SelectCard />} />
                    <Route path="/info" element={<Info />} />
                    <Route path="/recupero" element={<RecuperoCarta />} />
                    <Route path="/loader" element={<MatchMakingLoader />} />
                    <Route path="/battle/:battleId" element={<Battle />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </>
    );
}

export default App;