import React, { useState, useEffect, useCallback } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import Notification from '../components/Notification';
import { generateQuizQuestion } from '../services/geminiService';
import { loadXp, saveXp } from '../services/gameState';
import { calculateLevelInfo } from '../utils/levelingSystem';
import { QuizQuestion, NotificationInfo } from '../types';
import { BrainCircuit, CheckCircle, XCircle, Star, Award } from 'lucide-react';

const AIAcademy: React.FC = () => {
    const [xp, setXp] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [notifications, setNotifications] = useState<NotificationInfo[]>([]);
    const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);

    useEffect(() => {
        const initialXp = loadXp();
        setXp(initialXp);
        fetchNewQuestion(initialXp, []);
    }, []);

    const addNotification = useCallback((message: string, type: NotificationInfo['type'], icon: NotificationInfo['icon']) => {
        const newNotification: NotificationInfo = { id: Date.now().toString(), message, type, icon };
        setNotifications(prev => [newNotification, ...prev].slice(0, 3));
    }, []);


    const fetchNewQuestion = useCallback(async (currentXp: number, questionsToAvoid: string[]) => {
        setIsLoading(true);
        setCurrentQuestion(null);
        setSelectedAnswer(null);
        setIsAnswered(false);
        try {
            const levelTitle = calculateLevelInfo(currentXp).levelTitle;
            const questionData = await generateQuizQuestion(levelTitle, questionsToAvoid);
            setCurrentQuestion(questionData);
            setPreviousQuestions(prev => [...prev.slice(-5), questionData.question]); // Keep last 6
        } catch (error) {
            console.error("Failed to fetch new question:", error);
            // Handle error state in UI, maybe show a message
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleAnswerSelect = (index: number) => {
    if (isAnswered) return;

    setSelectedAnswer(index);
    setIsAnswered(true);

    if (currentQuestion && index === currentQuestion.correctAnswerIndex) {
        const oldLevelInfo = calculateLevelInfo(xp);
        const newXp = xp + 20;
        const newLevelInfo = calculateLevelInfo(newXp);

        setXp(newXp);
        saveXp(newXp);

        // Notificação de acerto
        addNotification("Parabéns! Você acertou! (+20 XP)", "success", CheckCircle);

        if (newLevelInfo.level > oldLevelInfo.level) {
            addNotification(`Você subiu para o Nível ${newLevelInfo.level}: ${newLevelInfo.levelTitle}!`, 'success', Award);
        }
    } else {
        // Notificação de erro
        addNotification("Ops! Essa não era a resposta correta.", "error", XCircle);
    }
};

    const getButtonClass = (index: number) => {
        if (!isAnswered) {
            return 'border-gray-300 dark:border-slate-600 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300';
        }
        
        const isCorrect = currentQuestion?.correctAnswerIndex === index;
        const isSelected = selectedAnswer === index;

        if (isCorrect) {
            return 'bg-green-100 dark:bg-green-900/40 border-green-500 text-green-800 dark:text-green-300';
        }
        if (isSelected && !isCorrect) {
            return 'bg-red-100 dark:bg-red-900/40 border-red-500 text-red-800 dark:text-red-300';
        }
        return 'border-gray-300 dark:border-slate-700 text-gray-500 dark:text-slate-500 opacity-70';
    };
    
    return (
        <div className="relative">
             <div className="absolute top-0 right-0 w-full max-w-sm z-10 space-y-2">
               {notifications.map(n => <Notification key={n.id} {...n} onDismiss={() => setNotifications(prev => prev.filter(item => item.id !== n.id))} />)}
            </div>

            <div className="flex justify-between items-center mb-8">
                <h1 className="text-4xl font-bold text-gray-900 dark:text-slate-100">Academia IA</h1>
                <div className="flex items-center gap-4 bg-slate-800 px-4 py-2 rounded-lg">
                    <div>
                        <span className="text-sm font-semibold text-slate-400">Nível {calculateLevelInfo(xp).level}</span>
                        <p className="text-lg font-bold text-slate-100">{calculateLevelInfo(xp).levelTitle}</p>
                    </div>
                    <div className="border-l border-slate-600 h-10"></div>
                    <div className="flex items-center gap-2">
                        <Star className="h-6 w-6 text-yellow-400" />
                        <span className="text-xl font-bold text-slate-100">{xp} XP</span>
                    </div>
                </div>
            </div>

            <Card className="max-w-3xl mx-auto">
                {isLoading && !currentQuestion ? (
                    <div className="text-center py-20">
                        <Spinner />
                        <p className="mt-4 text-slate-400">Geni está preparando uma nova pergunta para você...</p>
                    </div>
                ) : currentQuestion ? (
                    <div className="animate-fade-in">
                        <div className="flex items-start space-x-4 mb-6">
                            <div className="flex-shrink-0 pt-1">
                                <BrainCircuit className="h-8 w-8 text-blue-500" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-slate-200">{currentQuestion.question}</h3>
                        </div>
                        
                        <div className="space-y-3 mb-6">
                            {currentQuestion.options.map((option, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleAnswerSelect(index)}
                                    disabled={isAnswered}
                                    className={`w-full text-left p-4 border-2 rounded-lg transition-all flex items-center justify-between ${getButtonClass(index)}`}
                                >
                                    <span>{option}</span>
                                    {isAnswered && currentQuestion.correctAnswerIndex === index && <CheckCircle className="h-5 w-5 text-green-500" />}
                                    {isAnswered && selectedAnswer === index && currentQuestion.correctAnswerIndex !== index && <XCircle className="h-5 w-5 text-red-500" />}
                                </button>
                            ))}
                        </div>

                        {isAnswered && (
                            <div className="bg-blue-50 dark:bg-slate-700/70 border-l-4 border-blue-400 dark:border-blue-500 p-4 rounded-r-lg mb-6 animate-fade-in">
                                <p className="text-blue-800 dark:text-blue-300 font-semibold mb-2">
                                    {selectedAnswer === currentQuestion.correctAnswerIndex ? 'Resposta Correta! (+20 XP)' : 'Resposta Incorreta.'}
                                </p>
                                <p className="text-blue-700 dark:text-blue-300">
                                    {selectedAnswer === currentQuestion.correctAnswerIndex
                                        ? currentQuestion.explanation
                                        : (
                                            <>
                                                A resposta correta era: <strong>{currentQuestion.options[currentQuestion.correctAnswerIndex]}</strong>
                                                <br /><br />
                                                {currentQuestion.explanation}
                                            </>
                                        )
                                    }
                                </p>
                            </div>
                        )}
                        
                        {isAnswered && (
                            <Button onClick={() => fetchNewQuestion(xp, previousQuestions)} className="w-full" disabled={isLoading}>
                                {isLoading ? <Spinner /> : 'Próxima Pergunta'}
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-20">
                         <p className="mt-4 text-red-400">Não foi possível carregar a pergunta. Tente novamente.</p>
                         <Button onClick={() => fetchNewQuestion(xp, previousQuestions)} className="mt-4">Recarregar</Button>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default AIAcademy;
