import React, { useEffect, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import { PlayerContext } from '../context/PlayerContext';

const GameSessionManager: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const socket = useContext(SocketContext);
    const { player } = useContext(PlayerContext);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        // If we have an active player session in context, and a socket, but we are on a play route
        // We should ensure the server considers us connected.
        if (socket && player.pin && player.nickname && location.pathname.startsWith('/play')) {
            // Because player-join on the backend is idempotent for existing nicknames,
            // we can confidently emit this to "re-bind" our socket ID to the game state
            socket.emit('player-join', {
                pin: player.pin,
                nickname: player.nickname,
                avatar: player.avatar
            });

            // The backend catch-up logic we added will fire 'question-started' if a question is active.
            // That will route the player to /play/game automatically if they were stuck in /play/waiting.

            const handleKick = (msg: string) => {
                if (msg === 'Game not found') {
                    navigate('/');
                }
            };

            socket.on('error', handleKick);
            return () => {
                socket.off('error', handleKick);
            };
        }
    }, [socket, player.pin, player.nickname, player.avatar, location.pathname, navigate]);

    return <>{children}</>;
};

export default GameSessionManager;
