import React, { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';
import { PlayerContext } from '../../context/PlayerContext';
import { motion } from 'framer-motion';

const PlayerWaiting: React.FC = () => {
    const navigate = useNavigate();
    const socket = useContext(SocketContext);
    const { player } = useContext(PlayerContext);
    const { pin, nickname, avatar } = player;

    useEffect(() => {
        if (!pin || !nickname || !socket) {
            navigate('/');
            return;
        }

        socket.on('game-started', () => {
            // Waiting for first question
        });

        socket.on('question-started', (questionData: any) => {
            navigate(`/play/game`, { state: { question: questionData } });
        });

        // If the player already answered this question (detected on rejoin),
        // navigate them to PlayerGame which will show the waiting spinner (hasAnswered=true)
        socket.on('already-answered', () => {
            navigate(`/play/game`, { state: { question: null, alreadyAnswered: true } });
        });

        return () => {
            socket.off('game-started');
            socket.off('question-started');
            socket.off('already-answered');
        };
    }, [socket, pin, nickname, avatar, navigate]);

    return (
        <div className="min-h-screen bg-kahootGreen flex flex-col justify-center items-center text-white p-4">
            <motion.h1
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', bounce: 0.5 }}
                className="text-5xl md:text-6xl font-black mb-8 drop-shadow-lg"
            >
                You're in!
            </motion.h1>

            <motion.h2
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-3xl md:text-4xl font-bold bg-black/30 backdrop-blur-sm px-10 py-5 rounded-full shadow-2xl border border-white/20 flex items-center gap-4"
            >
                {avatar ? (
                    <img src={avatar} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-white/50" />
                ) : (
                    <span className="text-5xl bg-white/20 p-2 rounded-full">👤</span>
                )}
                {nickname}
            </motion.h2>

            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 1 }}
                className="mt-16 text-2xl font-semibold animate-pulse text-white/80"
            >
                See your nickname on screen
            </motion.p>
        </div>
    );
};

export default PlayerWaiting;
