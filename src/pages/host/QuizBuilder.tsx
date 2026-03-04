import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import { FiPlus, FiTrash2, FiSave, FiArrowLeft } from 'react-icons/fi';

interface Question {
    questionText: string;
    options: string[];
    correctOptionIndex: number;
    timeLimit: number;
}

interface Quiz {
    _id?: string;
    title: string;
    questions: Question[];
}

const COLORS = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];

const QuizBuilder: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { token } = useContext(AuthContext);

    const [quiz, setQuiz] = useState<Quiz>({
        title: 'New Quiz',
        questions: [
            {
                questionText: '',
                options: ['', '', '', ''],
                correctOptionIndex: 0,
                timeLimit: 20
            }
        ]
    });

    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (id && token) {
            fetchQuiz(id);
        }
    }, [id, token]);

    const fetchQuiz = async (quizId: string) => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/quizzes/${quizId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setQuiz(res.data);
        } catch (err) {
            console.error('Failed to fetch quiz', err);
        }
    };

    const handleSave = async () => {
        if (!token) return;
        setIsSaving(true);
        try {
            if (id) {
                // Update existing
                await axios.put(`${API_BASE_URL}/api/quizzes/${id}`, quiz, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            } else {
                // Create new
                await axios.post(`${API_BASE_URL}/api/quizzes`, quiz, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            alert('Failed to save quiz');
        } finally {
            setIsSaving(false);
        }
    };

    const currentQ = quiz.questions[currentQIndex];

    const updateQuestion = (field: keyof Question, value: any) => {
        const updatedQuestions = [...quiz.questions];
        updatedQuestions[currentQIndex] = { ...currentQ, [field]: value };
        setQuiz({ ...quiz, questions: updatedQuestions });
    };

    const updateOption = (index: number, text: string) => {
        const newOptions = [...currentQ.options];
        newOptions[index] = text;
        updateQuestion('options', newOptions);
    };

    const addQuestion = () => {
        const newQuestions = [...quiz.questions, {
            questionText: '',
            options: ['', '', '', ''],
            correctOptionIndex: 0,
            timeLimit: 20
        }];
        setQuiz({ ...quiz, questions: newQuestions });
        setCurrentQIndex(newQuestions.length - 1);
    };

    const deleteQuestion = (e: React.MouseEvent, index: number) => {
        e.stopPropagation();
        if (quiz.questions.length <= 1) return alert('A quiz must have at least one question.');

        const newQuestions = quiz.questions.filter((_, i) => i !== index);
        setQuiz({ ...quiz, questions: newQuestions });

        if (currentQIndex >= newQuestions.length) {
            setCurrentQIndex(newQuestions.length - 1);
        } else if (currentQIndex > index) {
            setCurrentQIndex(currentQIndex - 1);
        }
    };

    return (
        <div className="flex h-screen bg-gray-50 flex-col md:flex-row overflow-hidden">
            {/* Sidebar */}
            <div className="w-full md:w-64 bg-white border-r shadow-sm flex flex-col h-full z-10">
                <div className="p-4 border-b flex items-center gap-2 text-gray-600 cursor-pointer hover:text-black transition" onClick={() => navigate('/dashboard')}>
                    <FiArrowLeft /> Back to Dashboard
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    <AnimatePresence>
                        {quiz.questions.map((q, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                onClick={() => setCurrentQIndex(i)}
                                className={`p-3 rounded-lg cursor-pointer border-2 transition relative ${currentQIndex === i ? 'border-kahootBlue bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
                            >
                                <div className="text-xs font-bold text-gray-500 mb-1">Question {i + 1}</div>
                                <div className="text-sm font-semibold truncate">{q.questionText || 'Empty Question'}</div>

                                <button
                                    onClick={(e) => deleteQuestion(e, i)}
                                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                                >
                                    <FiTrash2 />
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                <div className="p-4 border-t bg-gray-50">
                    <button
                        onClick={addQuestion}
                        className="w-full py-3 bg-kahootBlue text-white font-bold rounded flex items-center justify-center gap-2 hover:bg-blue-700 transition"
                    >
                        <FiPlus /> Add Question
                    </button>
                </div>
            </div>

            {/* Main Editor */}
            <div className="flex-1 flex flex-col bg-gray-100 overflow-y-auto">
                {/* Topbar */}
                <div className="h-16 bg-white shadow-sm flex items-center justify-between px-8 shrink-0 relative z-0">
                    <input
                        type="text"
                        value={quiz.title}
                        onChange={e => setQuiz({ ...quiz, title: e.target.value })}
                        placeholder="Enter Quiz Title..."
                        className="text-2xl font-bold border-none outline-none focus:ring-0 bg-transparent w-full max-w-lg"
                    />
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-kahootGreen text-white px-6 py-2 rounded-full font-bold shadow hover:bg-green-700 transition flex items-center gap-2"
                    >
                        <FiSave /> {isSaving ? 'Saving...' : 'Save Quiz'}
                    </button>
                </div>

                {/* Canvas */}
                <div className="flex-1 p-4 md:p-8 flex flex-col max-w-5xl mx-auto w-full">

                    {/* Question Text */}
                    <div className="bg-white rounded-xl shadow-md p-6 mb-8 mt-4 text-center">
                        <input
                            type="text"
                            value={currentQ.questionText}
                            onChange={e => updateQuestion('questionText', e.target.value)}
                            placeholder="Start typing your question..."
                            className="w-full text-center text-3xl font-bold border-none outline-none placeholder-gray-300"
                        />
                    </div>

                    {/* Time Limit Setting */}
                    <div className="flex justify-end mb-4">
                        <div className="bg-white rounded-full shadow px-4 py-2 flex items-center gap-2">
                            <span className="font-bold text-gray-600">Time Limit:</span>
                            <select
                                value={currentQ.timeLimit}
                                onChange={e => updateQuestion('timeLimit', parseInt(e.target.value))}
                                className="bg-transparent font-bold text-black border-none outline-none cursor-pointer"
                            >
                                <option value="5">5 seconds</option>
                                <option value="10">10 seconds</option>
                                <option value="20">20 seconds</option>
                                <option value="30">30 seconds</option>
                                <option value="60">60 seconds</option>
                            </select>
                        </div>
                    </div>

                    {/* Answers Grid */}
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {currentQ.options.map((opt, i) => (
                            <motion.div
                                key={i}
                                layoutId={`option-${i}`}
                                className="relative rounded-lg shadow-md overflow-hidden flex items-stretch min-h-[120px]"
                                style={{ backgroundColor: COLORS[i % COLORS.length] }}
                            >
                                <div className="flex-1 p-4 flex items-center justify-center">
                                    <textarea
                                        value={opt}
                                        onChange={e => updateOption(i, e.target.value)}
                                        placeholder={`Add answer ${i + 1}`}
                                        className="w-full h-full bg-transparent border-none outline-none text-white text-center text-2xl font-bold placeholder-white/60 resize-none flex items-center"
                                    />
                                </div>

                                {/* Correct Toggle */}
                                <button
                                    onClick={() => updateQuestion('correctOptionIndex', i)}
                                    className={`w-16 flex items-center justify-center transition-colors border-l-2 border-black/10 ${currentQ.correctOptionIndex === i ? 'bg-kahootGreen text-white' : 'bg-black/20 text-white/50 hover:bg-black/30'}`}
                                    title="Mark as correct answer"
                                >
                                    <div className={`w-8 h-8 rounded-full border-4 flex items-center justify-center ${currentQ.correctOptionIndex === i ? 'border-white bg-kahootGreen' : 'border-white/50'}`}>
                                        {currentQ.correctOptionIndex === i && (
                                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </div>
                                </button>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuizBuilder;
