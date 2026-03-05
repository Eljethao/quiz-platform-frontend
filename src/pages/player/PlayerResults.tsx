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
    const { player, clearPlayerState } = useContext(PlayerContext);
    const { width, height } = useWindowSize();

    const { pin, nickname } = player;
    const { result } = location.state || {};

    const [position, setPosition] = useState<number | null>(null);
    const [isFinalResult, setIsFinalResult] = useState(false);
    const [finalScore, setFinalScore] = useState<number | null>(null);

    useEffect(() => {
        if (!pin || !nickname || !result || !socket) {
            navigate('/');
            return;
        }

        socket.on('question-started', (questionData: any) => {
            navigate(`/play/game`, { state: { question: questionData } });
        });

        socket.on('leaderboard', (data: { players: PlayerScore[]; isFinal: boolean }) => {
            // Support both old array format and new object format backward-compatibly
            const playerArray = Array.isArray(data) ? data : data.players;
            const finalFlag = Array.isArray(data) ? false : data.isFinal;

            const idx = playerArray.findIndex(p => p.nickname === nickname);
            if (idx !== -1) {
                setPosition(idx + 1);
                setFinalScore(playerArray[idx].score);
            }
            if (finalFlag) {
                setIsFinalResult(true);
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
        bgColor = 'bg-kahootPurple';
        titleText = 'Time is Up!';
    }

    // ── Final Results Screen ──────────────────────────────────────────
    if (isFinalResult) {
        const handleGoHome = () => {
            clearPlayerState(); // clear the localStorage session
            navigate('/');
        };

        return (
            <div className="min-h-screen bg-gradient-to-br from-kahootPurple to-indigo-900 flex flex-col py-16 items-center text-white px-4 relative overflow-hidden">
                <Confetti width={width} height={height} recycle={false} numberOfPieces={600} gravity={0.12} />

                <motion.h1
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.5 }}
                    className="text-5xl md:text-7xl font-black mb-4 drop-shadow-xl z-10 text-center"
                >
                    Game Over! 🎉
                </motion.h1>

                {position && (
                    <motion.p
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-3xl font-bold mb-6 drop-shadow z-10 text-center text-yellow-300"
                    >
                        You placed #{position}!
                    </motion.p>
                )}

                <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="bg-black/30 backdrop-blur-sm rounded-2xl p-10 w-full max-w-sm text-center border border-white/10 shadow-2xl z-10 mb-10"
                >
                    <p className="text-xl font-semibold mb-2 text-white/80 uppercase tracking-widest">Final Score</p>
                    <motion.p
                        key={finalScore}
                        initial={{ scale: 1.5 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', bounce: 0.5 }}
                        className="text-7xl font-black"
                    >
                        {finalScore ?? result.score}
                    </motion.p>
                </motion.div>

                <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.2 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleGoHome}
                    className="bg-white text-kahootPurple font-black text-2xl py-4 px-12 rounded-xl shadow-xl border-b-4 border-white/30 hover:bg-gray-100 transition z-10"
                >
                    🏠 Go Home
                </motion.button>
            </div>
        );
    }

    // ── Per-Question Result Screen ────────────────────────────────────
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
