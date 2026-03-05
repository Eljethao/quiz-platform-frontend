import React, { useEffect, useState, useContext, useRef } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import { FaTrophy, FaMedal } from 'react-icons/fa';

const COLORS = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];

interface PlayerScore {
    nickname: string;
    avatar: string;
    score: number;
}

const HostGame: React.FC = () => {
    const { pin } = useParams<{ pin: string }>();
    const location = useLocation();
    const navigate = useNavigate();
    const socket = useContext(SocketContext);
    const { width, height } = useWindowSize();

    // Recover quiz from location state or localStorage
    const savedQuiz = localStorage.getItem(`host_quiz_${pin}`);
    const initialQuiz = location.state?.quiz || (savedQuiz ? JSON.parse(savedQuiz) : null);
    const quiz = initialQuiz;

    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
    const [timeLeft, setTimeLeft] = useState(0);
    const [answersCount, setAnswersCount] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0, 3: 0 });
    const [totalAnswered, setTotalAnswered] = useState(0);
    const [totalPlayers, setTotalPlayers] = useState(location.state?.players?.length ?? 0);
    const [showResults, setShowResults] = useState(false);
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [leaderboardData, setLeaderboardData] = useState<PlayerScore[]>([]);

    // Recovery state
    const [isRecovering, setIsRecovering] = useState(!location.state?.players);
    // Countdown shown on leaderboard before auto-advancing to next question
    const [leaderboardCountdown, setLeaderboardCountdown] = useState<number | null>(null);
    const autoNextRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!socket) return;

        if (quiz) {
            localStorage.setItem(`host_quiz_${pin}`, JSON.stringify(quiz));
        }

        if (isRecovering) {
            socket.emit('request-current-state', { pin, isHost: true });
        }

        socket.on('host-state-recovered', (state: { currentQuestionIndex: number; isActive: boolean; players: any[] }) => {
            setTotalPlayers(state.players.length);
            setCurrentQuestionIndex(state.currentQuestionIndex);

            if (state.currentQuestionIndex >= 0 && state.isActive) {
                // We're mid-question, to be perfectly safe we just show the results early so the host can progress
                setShowResults(true);
            }
            setIsRecovering(false);
        });

        socket.on('player-answered', (data: { answerIndex: number }) => {
            setAnswersCount(prev => ({ ...prev, [data.answerIndex]: (prev[data.answerIndex] || 0) + 1 }));
            setTotalAnswered(prev => prev + 1);
        });

        socket.on('leaderboard', (data: any) => {
            const players = Array.isArray(data) ? data : data.players;
            setLeaderboardData(players);
            setShowLeaderboard(true);
        });

        return () => {
            socket.off('player-answered');
            socket.off('leaderboard');
            socket.off('host-state-recovered');
        };
    }, [socket, pin, quiz, isRecovering]);

    // Timer countdown
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        if (timeLeft > 0 && !showResults) {
            timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
        } else if (timeLeft === 0 && currentQuestionIndex >= 0 && !showResults) {
            setShowResults(true);
            socket?.emit('time-up', pin);
        }
        return () => clearTimeout(timer);
    }, [timeLeft, showResults, currentQuestionIndex, socket, pin]);

    // Auto-advance countdown on leaderboard (only if there are more questions)
    useEffect(() => {
        if (!showLeaderboard) {
            setLeaderboardCountdown(null);
            if (autoNextRef.current) clearTimeout(autoNextRef.current);
            return;
        }
        const isFinal = currentQuestionIndex >= quiz.questions.length - 1;
        if (isFinal) return; // Don't auto-advance on the final leaderboard

        setLeaderboardCountdown(5);
    }, [showLeaderboard, currentQuestionIndex, quiz]);

    useEffect(() => {
        if (leaderboardCountdown === null) return;
        if (leaderboardCountdown === 0) {
            handleNextQuestion();
            return;
        }
        const t = setTimeout(() => setLeaderboardCountdown(c => (c !== null ? c - 1 : null)), 1000);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leaderboardCountdown]);

    const handleNextQuestion = () => {
        if (autoNextRef.current) clearTimeout(autoNextRef.current);
        setLeaderboardCountdown(null);
        const nextIndex = currentQuestionIndex + 1;
        if (nextIndex < quiz.questions.length) {
            const q = quiz.questions[nextIndex];
            setCurrentQuestionIndex(nextIndex);
            setTimeLeft(q.timeLimit);
            setShowResults(false);
            setShowLeaderboard(false);
            setAnswersCount({ 0: 0, 1: 0, 2: 0, 3: 0 });
            setTotalAnswered(0);
            socket?.emit('next-question', { pin, question: q });
        } else {
            socket?.emit('show-leaderboard', { pin, isFinal: true });
        }
    };

    const handleShowLeaderboard = () => {
        socket?.emit('show-leaderboard', { pin, isFinal: currentQuestionIndex >= quiz!.questions.length - 1 });
    };

    if (!quiz || isRecovering) return (
        <div className="min-h-screen bg-kahootPurple flex flex-col items-center justify-center text-white">
            <h1 className="text-3xl font-bold mb-4">Reconnecting Host...</h1>
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-white mt-4" />
        </div>
    );

    const isFinalLeaderboard = currentQuestionIndex >= quiz.questions.length - 1;

    // All players answered early — show a "Next" button before timer expires
    const allAnswered = totalPlayers > 0 && totalAnswered >= totalPlayers;

    if (showLeaderboard) {
        return (
            <div className="min-h-screen bg-kahootPurple p-4 md:p-8 flex flex-col items-center relative overflow-hidden">
                {isFinalLeaderboard && <Confetti width={width} height={height} recycle={false} numberOfPieces={800} gravity={0.15} />}

                <motion.h1
                    initial={{ y: -50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.5 }}
                    className="text-5xl md:text-7xl font-black text-white mb-12 drop-shadow-xl z-10"
                >
                    {isFinalLeaderboard ? 'Final Podium' : 'Leaderboard'}
                </motion.h1>

                <div className="w-full max-w-4xl flex flex-col gap-4 z-10">
                    <AnimatePresence>
                        {leaderboardData.slice(0, 5).map((player, idx) => {
                            const isFirst = idx === 0;
                            const isSecond = idx === 1;
                            const isThird = idx === 2;

                            let bgClass = "bg-white";
                            let icon = null;

                            if (isFinalLeaderboard) {
                                if (isFirst) {
                                    bgClass = "bg-gradient-to-r from-yellow-300 to-yellow-500 transform scale-105 border-4 border-yellow-200";
                                    icon = <FaTrophy className="text-yellow-100 text-4xl mr-4" />;
                                } else if (isSecond) {
                                    bgClass = "bg-gradient-to-r from-gray-200 to-gray-400";
                                    icon = <FaMedal className="text-gray-100 text-3xl mr-4" />;
                                } else if (isThird) {
                                    bgClass = "bg-gradient-to-r from-amber-600 to-amber-700 text-white";
                                    icon = <FaMedal className="text-amber-200 text-3xl mr-4" />;
                                }
                            }

                            return (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, x: -100 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{
                                        delay: isFinalLeaderboard ? (4 - idx) * 0.5 : idx * 0.1,
                                        type: 'spring',
                                        bounce: 0.4
                                    }}
                                    className={`${bgClass} p-6 rounded-xl shadow-2xl flex justify-between items-center text-2xl md:text-4xl font-black transition-all`}
                                >
                                    <div className="flex items-center">
                                        {icon}
                                        <span className={isFinalLeaderboard && isThird ? 'text-white flex items-center gap-3' : 'text-gray-800 flex items-center gap-3'}>
                                            {player.avatar ? (
                                                <img src={player.avatar} alt="Avatar" className="w-12 md:w-16 h-12 md:h-16 rounded-full shadow-inner border border-gray-300" />
                                            ) : (
                                                <span className="text-3xl md:text-5xl">👤</span>
                                            )}
                                            <span>{idx + 1}. {player.nickname}</span>
                                        </span>
                                    </div>
                                    <span className={isFinalLeaderboard && isThird ? 'text-amber-100 drop-shadow' : 'text-kahootBlue drop-shadow'}>
                                        {player.score}
                                    </span>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>

                <div className="mt-16 flex flex-col items-center gap-4 z-10">
                    {!isFinalLeaderboard ? (
                        <>
                            {leaderboardCountdown !== null && (
                                <motion.p
                                    key={leaderboardCountdown}
                                    initial={{ scale: 1.3, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="text-white/70 text-2xl font-bold"
                                >
                                    Next question in {leaderboardCountdown}s...
                                </motion.p>
                            )}
                            <motion.button
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.5 }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleNextQuestion}
                                className="bg-kahootBlue text-white font-bold text-2xl py-4 px-12 rounded-lg shadow-xl border-b-4 border-blue-800 hover:bg-blue-600 transition"
                            >
                                Next Question →
                            </motion.button>
                        </>
                    ) : (
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 3 }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate('/dashboard')}
                            className="bg-white text-kahootPurple font-black text-2xl py-4 px-12 rounded-lg shadow-xl border-b-4 border-gray-300 hover:bg-gray-100 transition"
                        >
                            Return to Dashboard
                        </motion.button>
                    )}
                </div>
            </div>
        );
    }

    if (currentQuestionIndex === -1) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center">
                <h1 className="text-5xl font-bold text-gray-800 mb-8">{quiz.title}</h1>
                <button
                    onClick={handleNextQuestion}
                    className="bg-kahootBlue text-white font-bold text-3xl py-4 px-12 rounded shadow-lg hover:brightness-110 transition"
                >
                    Start Quiz
                </button>
            </div>
        );
    }

    const currentQ = quiz.questions[currentQuestionIndex];

    const chartData = currentQ.options.map((_opt: string, i: number) => ({
        name: `Option ${i + 1}`,
        count: answersCount[i] || 0,
        isCorrect: i === currentQ.correctOptionIndex
    }));

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            <div className="bg-white p-8 text-center shadow-md relative">
                <h2 className="text-4xl font-extrabold text-gray-800">{currentQ.questionText}</h2>

                {!showResults && (
                    <div className="absolute right-8 top-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
                        <div className="bg-purple-600 text-white w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold shadow-lg">
                            {timeLeft}
                        </div>
                        {/* Show early Next button if all players answered */}
                        {allAnswered && (
                            <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                onClick={() => {
                                    setShowResults(true);
                                    socket?.emit('time-up', pin);
                                }}
                                className="bg-kahootBlue text-white font-bold text-sm py-2 px-4 rounded shadow-lg hover:brightness-110 transition"
                            >
                                All Answered — Next ✓
                            </motion.button>
                        )}
                    </div>
                )}

                {showResults && (
                    <button
                        onClick={handleShowLeaderboard}
                        className="absolute right-8 top-1/2 -translate-y-1/2 bg-kahootBlue text-white font-bold text-xl py-3 px-6 rounded shadow-lg hover:brightness-110 transition"
                    >
                        Next
                    </button>
                )}
            </div>

            {/* Answer count progress */}
            {!showResults && totalPlayers > 0 && (
                <div className="bg-white border-t border-gray-100 px-8 py-2 flex items-center gap-3 text-gray-500 text-sm font-semibold">
                    <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                        <motion.div
                            className="bg-kahootBlue h-2 rounded-full"
                            animate={{ width: `${(totalAnswered / totalPlayers) * 100}%` }}
                            transition={{ ease: 'easeOut' }}
                        />
                    </div>
                    <span>{totalAnswered} / {totalPlayers} answered</span>
                </div>
            )}

            <div className="flex-1 flex flex-col items-center justify-center p-8">
                {showResults ? (
                    <div className="w-full max-w-4xl h-96 bg-white p-4 rounded shadow">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <XAxis dataKey="name" tick={false} />
                                <Tooltip />
                                <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                                    {chartData.map((entry: { isCorrect: boolean }, index: number) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={entry.isCorrect ? '#26890c' : '#e21b3c'}
                                            opacity={entry.isCorrect ? 1 : 0.4}
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4 w-full max-w-6xl h-full pb-8">
                        {currentQ.options.map((opt: string, i: number) => (
                            <div
                                key={i}
                                className="kahoot-btn text-3xl flex items-center shadow-md"
                                style={{ backgroundColor: COLORS[i % COLORS.length] }}
                            >
                                <span>{opt}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default HostGame;
