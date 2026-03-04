import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import { FiPlay, FiEdit, FiTrash2, FiPlus } from 'react-icons/fi';

interface Question {
    questionText: string;
    options: string[];
    correctOptionIndex: number;
    timeLimit: number;
}

interface Quiz {
    _id: string;
    title: string;
    questions: Question[];
}

const Dashboard: React.FC = () => {
    const { token, logout } = useContext(AuthContext);
    const [quizzes, setQuizzes] = useState<Quiz[]>([]);
    const navigate = useNavigate();

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchQuizzes();
    }, [token]);

    const fetchQuizzes = async () => {
        try {
            if (token) {
                const res = await axios.get(`${API_BASE_URL}/api/quizzes`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setQuizzes(res.data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreateNew = () => {
        navigate('/host/quiz/edit');
    };

    const handleEdit = (quizId: string) => {
        navigate(`/host/quiz/edit/${quizId}`);
    };

    const handleDelete = async (id: string) => {
        try {
            if (token) {
                await axios.delete(`${API_BASE_URL}/api/quizzes/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                fetchQuizzes();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleHostGame = (quizId: string) => {
        navigate(`/host/lobby/new`, { state: { quizId } });
    };

    return (
        <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans">
            <div className="max-w-5xl mx-auto">
                <div className="flex justify-between items-center mb-10 pb-4 border-b-2 border-gray-200">
                    <h1 className="text-4xl font-black tracking-tight text-gray-900">Host Dashboard</h1>
                    <button
                        onClick={logout}
                        className="text-gray-500 font-bold hover:text-red-500 transition-colors"
                    >
                        Log out
                    </button>
                </div>

                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-2xl font-bold text-gray-700">My Quizzes</h2>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleCreateNew}
                        className="bg-kahootBlue text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                        <FiPlus /> Create New Quiz
                    </motion.button>
                </div>

                {quizzes.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
                        <p className="text-gray-400 font-bold text-xl">No quizzes found. Create one to get started!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence>
                            {quizzes.map(quiz => (
                                <motion.div
                                    layout
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.2 }}
                                    key={quiz._id}
                                    className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
                                >
                                    <div className="flex-1">
                                        <h3 className="text-2xl font-bold text-gray-900 mb-2 truncate">{quiz.title}</h3>
                                        <p className="text-gray-500 font-semibold">{quiz.questions.length} questions</p>
                                    </div>

                                    <div className="mt-6 flex justify-between items-center gap-2">
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={() => handleHostGame(quiz._id)}
                                            className="bg-kahootGreen text-white px-4 py-2 rounded-lg font-bold shadow hover:bg-green-700 transition flex items-center gap-2 w-full justify-center"
                                        >
                                            <FiPlay /> Host
                                        </motion.button>

                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleEdit(quiz._id)}
                                                className="bg-gray-100 text-gray-600 p-3 rounded-lg font-bold hover:bg-gray-200 hover:text-kahootBlue transition"
                                                title="Edit"
                                            >
                                                <FiEdit />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(quiz._id)}
                                                className="bg-red-50 text-red-500 p-3 rounded-lg font-bold hover:bg-red-500 hover:text-white transition"
                                                title="Delete"
                                            >
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
