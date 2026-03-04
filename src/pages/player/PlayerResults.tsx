import React, { useEffect, useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';
import { PlayerContext } from '../../context/PlayerContext';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import { motion, AnimatePresence } from 'framer-motion';

interface PlayerScore {
    nickname: string;
    score: number;
}

const PlayerResults: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const socket = useContext(SocketContext);
    const { player } = useContext(PlayerContext);
    const { width, height } = useWindowSize();

    const { pin, nickname } = player;
    const { result } = location.state || {};
    const [position, setPosition] = useState<number | null>(null);

    useEffect(() => {
        if (!pin || !nickname || !result || !socket) {
            navigate('/');
            return;
        }

        socket.on('question-started', (questionData: any) => {
            navigate(`/play/game`, { state: { pin, nickname, question: questionData } });
        });

        socket.on('leaderboard', (data: PlayerScore[]) => {
            const idx = data.findIndex(p => p.nickname === nickname);
            if (idx !== -1) {
                setPosition(idx + 1);
            }
        });

        return () => {
            socket.off('question-started');
            socket.off('leaderboard');
        };
    }, [socket, pin, nickname, navigate, result]);

    if (!result) return null;

    const isTimeout = result.isTimeout;
    const isCorrect = result.isCorrect && !isTimeout;

    let bgColor = 'bg-kahootRed';
    let titleText = 'Incorrect';

    if (isCorrect) {
        bgColor = 'bg-kahootGreen';
        titleText = 'Correct!';
    } else if (isTimeout) {
        bgColor = 'bg-kahootPurple'; // Use a neutral color for timeout
        titleText = 'Time is Up!';
    }

    return (
        <div className={`min-h-screen ${bgColor} flex flex-col py-16 items-center text-white px-4 relative overflow-hidden`}>
            {isCorrect && <Confetti width={width} height={height} recycle={false} numberOfPieces={500} />}

            <AnimatePresence>
                <motion.h1
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1, rotate: isCorrect ? [0, -10, 10, 0] : 0 }}
                    transition={{ type: 'spring', bounce: 0.5, duration: 0.8 }}
                    className="text-6xl font-black mb-4 drop-shadow-md z-10 text-center"
                >
                    {titleText}
                </motion.h1>

                {!isCorrect && !isTimeout && (
                    <motion.p
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-2xl font-bold mb-12 drop-shadow z-10 text-center"
                    >
                        Better luck next time!
                    </motion.p>
                )}
                {isTimeout && (
                    <motion.p
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-2xl font-bold mb-12 drop-shadow z-10 text-center"
                    >
                        You didn't answer in time.
                    </motion.p>
                )}
                {isCorrect && (
                    <motion.p
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-3xl font-bold mb-12 drop-shadow z-10"
                    >
                        +{result.scoreEarned} pts
                    </motion.p>
                )}

                <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="bg-black/30 backdrop-blur-sm rounded-2xl p-8 w-full max-w-sm text-center border border-white/10 shadow-2xl z-10"
                >
                    <p className="text-xl font-semibold mb-2 text-white/80 uppercase tracking-widest">Total Score</p>
                    <motion.p
                        key={result.score}
                        initial={{ scale: 1.5 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', bounce: 0.5 }}
                        className="text-6xl font-black"
                    >
                        {result.score}
                    </motion.p>
                </motion.div>

                {position && (
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.9, type: 'spring' }}
                        className="mt-12 text-4xl font-black text-yellow-300 drop-shadow-lg z-10 bg-black/20 px-8 py-4 rounded-full"
                    >
                        You placed #{position}!
                    </motion.div>
                )}
            </AnimatePresence>

            {!position && (
                <p className="mt-8 text-xl font-bold opacity-80">Waiting for host...</p>
            )}
        </div>
    );
};

export default PlayerResults;
