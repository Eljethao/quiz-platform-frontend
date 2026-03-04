import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { PlayerProvider } from './context/PlayerContext';
import GameSessionManager from './components/GameSessionManager';

// Pages
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/host/Dashboard';
import HostLobby from './pages/host/HostLobby';
import HostGame from './pages/host/HostGame';
import QuizBuilder from './pages/host/QuizBuilder';

import PlayerWaiting from './pages/player/PlayerWaiting';
import PlayerGame from './pages/player/PlayerGame';
import PlayerResults from './pages/player/PlayerResults';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

function App() {
    return (
        <AuthProvider>
            <SocketProvider>
                <PlayerProvider>
                    <Router>
                        <GameSessionManager>
                            <div className="min-h-screen bg-gray-100 font-sans text-gray-900">
                                <Routes>
                                    {/* Public/Player Routes */}
                                    <Route path="/" element={<LandingPage />} />
                                    <Route path="/play/waiting" element={<PlayerWaiting />} />
                                    <Route path="/play/game" element={<PlayerGame />} />
                                    <Route path="/play/results" element={<PlayerResults />} />

                                    {/* Auth Routes */}
                                    <Route path="/login" element={<Login />} />
                                    <Route path="/register" element={<Register />} />

                                    {/* Host Routes */}
                                    <Route path="/dashboard" element={<Dashboard />} />
                                    <Route path="/host/lobby/:pin" element={<HostLobby />} />
                                    <Route path="/host/game/:pin" element={<HostGame />} />
                                    <Route path="/host/quiz/edit/:id?" element={<QuizBuilder />} />
                                </Routes>
                            </div>
                        </GameSessionManager>
                    </Router>
                </PlayerProvider>
            </SocketProvider>
        </AuthProvider>
    );
}

export default App;
