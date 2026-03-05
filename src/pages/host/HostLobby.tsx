import React, { useEffect, useState, useContext } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';
import { AuthContext } from '../../context/AuthContext';
import axios from 'axios';
import { API_BASE_URL } from '../../config/api';

interface Player {
    nickname: string;
    avatar: string;
    socketId: string;
    score: number;
}

const HostLobby: React.FC = () => {
    const { pin } = useParams<{ pin: string }>();
    const location = useLocation();
    const navigate = useNavigate();
    const socket = useContext(SocketContext);
    const { user, token } = useContext(AuthContext);

    const [gamePin, setGamePin] = useState(pin === 'new' ? '' : pin);
    const [players, setPlayers] = useState<Player[]>([]);
    const [quiz, setQuiz] = useState<any>(null);

    useEffect(() => {
        const quizId = location.state?.quizId;
        if (!quizId || !socket || !user) return;

        const fetchQuiz = async () => {
            try {
                if (token) {
                    const res = await axios.get(`${API_BASE_URL}/api/quizzes/${quizId}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setQuiz(res.data);

                    if (pin === 'new') {
                        socket.emit('host-join', { quizId, hostId: user.id });
                    }
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchQuiz();

        const handleGameCreated = (data: { pin: string }) => {
            setGamePin(data.pin);
            // Save quiz to localStorage purely so HostGame can survive a hard refresh
            if (quiz) {
                localStorage.setItem(`host_quiz_${data.pin}`, JSON.stringify(quiz));
            }
        };

        const handleUpdateLobby = (playerList: Player[]) => {
            setPlayers(playerList);
        };

        socket.on('update-lobby', handleUpdateLobby);
        socket.on('game-created', handleGameCreated);

        return () => {
            socket.off('game-created');
            socket.off('update-lobby');
        };
    }, [socket, location.state, pin, token, user]);

    const handleStartGame = () => {
        if (socket && gamePin && quiz) {
            socket.emit('start-game', gamePin);
            navigate(`/host/game/${gamePin}`, { state: { quiz, players } });
        }
    };

    return (
        <div className="min-h-screen bg-kahootPurple flex flex-col pt-16 items-center">
            <div className="text-white text-center mb-8">
                <h2 className="text-3xl font-bold mb-2">Join at <span className="font-black text-4xl">www.kahoot.com</span> (or your IP)</h2>
                <p className="text-2xl mt-4">with Game PIN:</p>
                <div className="bg-white text-kahootPurple font-black text-8xl py-4 px-12 rounded mt-2 shadow-2xl tracking-widest inline-block">
                    {gamePin || '...'}
                </div>
            </div>

            <div className="w-full flex justify-between px-16 items-center mb-8">
                <div className="bg-gray-900 text-white font-bold text-2xl py-2 px-8 rounded-full shadow-lg">
                    {players.length} Players
                </div>

                <button
                    onClick={handleStartGame}
                    className="bg-kahootBlue text-white font-bold text-3xl py-4 px-12 rounded shadow-lg hover:brightness-110 active:scale-95 transition"
                >
                    Start
                </button>
            </div>

            <div className="w-full max-w-6xl flex flex-wrap gap-4 px-16 pb-16 justify-center">
                {players.map((p, i) => (
                    <div key={i} className="text-white font-bold text-2xl bg-black bg-opacity-30 px-6 py-2 rounded-full shadow flex items-center gap-3">
                        {p.avatar ? (
                            <img src={p.avatar} alt={p.nickname} className="w-10 h-10 rounded-full border-2 border-white/30" />
                        ) : (
                            <span className="text-3xl">👤</span>
                        )}
                        <span>{p.nickname}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default HostLobby;
