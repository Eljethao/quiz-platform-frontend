import React, { useEffect, useRef, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { SocketContext } from '../context/SocketContext';
import { PlayerContext } from '../context/PlayerContext';

const GameSessionManager: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const socket = useContext(SocketContext);
    const { player } = useContext(PlayerContext);
    const navigate = useNavigate();
    const hasRejoined = useRef(false);

    useEffect(() => {
        if (!socket || !player.pin || !player.nickname) {
            hasRejoined.current = false;
            return;
        }

        // Only rejoin once per socket connection lifecycle, not on every route change.
        // This prevents the GameSessionManager from spamming 'player-join' when the
        // player navigates between /play/game → /play/results, which would cause the
        // backend to emit 'question-started' again and reset the answered state.
        if (hasRejoined.current) return;
        hasRejoined.current = true;

        socket.emit('player-join', {
            pin: player.pin,
            nickname: player.nickname,
            avatar: player.avatar
        });

        const handleKick = (msg: string) => {
            if (msg === 'Game not found') {
                navigate('/');
            }
        };

        socket.on('error', handleKick);
        return () => {
            socket.off('error', handleKick);
        };
    }, [socket, player.pin, player.nickname, player.avatar, navigate]);
    // ↑ Intentionally removed location.pathname from deps.
    //   We only want to rejoin when the socket or player identity changes,
    //   not on every navigation event.

    return <>{children}</>;
};

export default GameSessionManager;
