import React, { useState, useEffect, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';
import { PlayerContext } from '../../context/PlayerContext';
import { motion, AnimatePresence } from 'framer-motion';

const COLORS = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];

const PlayerGame: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const socket = useContext(SocketContext);
    const { player } = useContext(PlayerContext);

    const { pin, nickname } = player;
    const { alreadyAnswered } = location.state || {};

    // If the server told us we already answered this question (e.g., after page refresh),
    // start in the waiting state so the question is not shown again.
    const [currentQuestion, setCurrentQuestion] = useState(location.state?.question || null);
    const [hasAnswered, setHasAnswered] = useState(alreadyAnswered === true);
    const [isRecovering, setIsRecovering] = useState(!currentQuestion);

    useEffect(() => {
        if (!pin || !nickname || !socket) {
            navigate('/');
            return;
        }

        if (isRecovering) {
            socket.emit('request-current-state', { pin, isHost: false });
        }

        socket.on('answer-result', (result: any) => {
            navigate('/play/results', { state: { result } });
        });

        socket.on('question-started', (questionData: any) => {
            setHasAnswered(false);
            setCurrentQuestion(questionData);
            setIsRecovering(false);
            // Update history state so a normal refresh next time might catch it
            window.history.replaceState({ ...window.history.state, usr: { question: questionData } }, '');
        });

        socket.on('already-answered', () => {
            setHasAnswered(true);
            setIsRecovering(false);
        });

        return () => {
            socket.off('answer-result');
            socket.off('question-started');
            socket.off('already-answered');
        };
    }, [socket, pin, nickname, isRecovering, navigate]);

    const handleAnswerSubmit = (index: number) => {
        if (hasAnswered || !socket) return;
        setHasAnswered(true);
        socket.emit('submit-answer', { pin, answerIndex: index });
    };

    if (isRecovering || !currentQuestion) {
        return (
            <div className="min-h-screen bg-kahootPurple flex flex-col justify-center items-center text-white">
                <h1 className="text-3xl font-bold mb-4">Reconnecting to game...</h1>
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-white mt-4" />
            </div>
        );
    }

    if (hasAnswered) {
        return (
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="min-h-screen bg-kahootPurple flex flex-col justify-center items-center text-white p-4 relative overflow-hidden"
                >
                    <motion.h1
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="text-4xl font-black mb-4 text-center drop-shadow-md z-10"
                    >
                        Waiting for others...
                    </motion.h1>
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', delay: 0.4 }}
                        className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-white mt-8 shadow-lg z-10"
                    />
                </motion.div>
            </AnimatePresence>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen bg-gray-100 p-2 md:p-4 flex flex-col pt-16"
        >
            <motion.div
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="bg-white p-6 md:p-10 text-center shadow-lg rounded-2xl mb-6 max-w-4xl mx-auto w-full border border-gray-100"
            >
                <h2 className="text-3xl md:text-5xl font-black text-gray-800 tracking-tight">{currentQuestion.questionText}</h2>
            </motion.div>

            <div className="flex-1 grid grid-cols-2 gap-2 md:gap-4 pb-2 max-w-5xl mx-auto w-full">
                <AnimatePresence>
                    {currentQuestion.options.map((opt: string, i: number) => (
                        <motion.button
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ delay: i * 0.1, type: 'spring' }}
                            key={i}
                            onClick={() => handleAnswerSubmit(i)}
                            className="kahoot-btn text-2xl md:text-4xl shadow-xl border-b-8 border-r-8 border-black/20 relative overflow-hidden group"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        >
                            <span className="relative z-10 font-black drop-shadow-md">{opt}</span>
                            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity" />
                        </motion.button>
                    ))}
                </AnimatePresence>
            </div>
        </motion.div>
    );
};

export default PlayerGame;
