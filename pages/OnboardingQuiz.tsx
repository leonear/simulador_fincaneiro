import React, { useState } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { CheckCircle, XCircle, Award, Target, BarChart2, Shield, HelpCircle, TrendingUp, PiggyBank } from 'lucide-react';

const quizzes = {
  fixedIncome: {
    title: 'Quiz Rápido: Renda Fixa',
    questions: [
      {
        icon: <HelpCircle className="h-8 w-8 text-blue-500" />,
        question: 'O que é "Renda Fixa"?',
        options: [
          'Investir em imóveis para alugar.',
          'Um tipo de investimento onde a forma de calcular o rendimento é definida no momento da aplicação.',
          'Comprar e vender ações de empresas rapidamente.',
        ],
        correctAnswer: 1,
        explanation: 'Correto! Na Renda Fixa, você "empresta" seu dinheiro para um emissor (como um banco ou o governo) e já sabe como seu dinheiro vai render. É um investimento mais previsível!',
      },
      {
        icon: <PiggyBank className="h-8 w-8 text-green-500" />,
        question: 'Qual destes é um exemplo de investimento em Renda Fixa?',
        options: [
            'Ações da TechCorp', 
            'Tesouro SELIC', 
            'Um apartamento'
        ],
        correctAnswer: 1,
        explanation: 'Isso mesmo! O Tesouro SELIC é um título do governo, um clássico da Renda Fixa. Ações são Renda Variável e imóveis são investimentos alternativos.',
      },
      {
        icon: <Shield className="h-8 w-8 text-yellow-500" />,
        question: 'Na Renda Fixa, o risco geralmente é...',
        options: [
            'Maior que na Renda Variável', 
            'Menor que na Renda Variável', 
            'Igual à Renda Variável'
        ],
        correctAnswer: 1,
        explanation: 'Exato! A Renda Fixa é conhecida por ser mais segura e previsível, por isso o risco é menor. Ótimo para quem está começando!',
      },
    ],
  },
  stockMarket: {
    title: 'Quiz Rápido: Mercado de Ações',
    questions: [
      {
        icon: <BarChart2 className="h-8 w-8 text-blue-500" />,
        question: 'O que são "Ações" de uma empresa?',
        options: [
          'Pequenos pedaços do capital de uma empresa que você pode comprar.',
          'Empréstimos que você faz para a empresa.',
          'Um bônus que a empresa te dá por ser cliente.',
        ],
        correctAnswer: 0,
        explanation: 'Exato! Ao comprar uma ação, você se torna um pequeno sócio da empresa, participando dos seus lucros e valorização. É um investimento de Renda Variável.',
      },
      {
        icon: <TrendingUp className="h-8 w-8 text-green-500" />,
        question: 'O que significa "volatilidade" no mercado de ações?',
        options: [
            'A garantia de que o preço sempre vai subir.', 
            'A velocidade com que você recebe os lucros.', 
            'A frequência e intensidade com que o preço de uma ação sobe e desce.'
        ],
        correctAnswer: 2,
        explanation: 'Perfeito! Volatilidade são os "altos e baixos" do mercado. Entender isso ajuda a manter a calma e pensar no longo prazo.',
      },
      {
        icon: <Shield className="h-8 w-8 text-yellow-500" />,
        question: 'O que significa "Diversificação" nos investimentos?',
        options: [
          'Colocar todo o seu dinheiro na ação que mais está subindo.',
          'Não misturar diferentes tipos de investimentos para não confundir.',
          'Distribuir seu dinheiro em diferentes tipos de investimentos para reduzir riscos.',
        ],
        correctAnswer: 2,
        explanation: 'Perfeito! Diversificar é como o ditado "não colocar todos os ovos na mesma cesta". Se um investimento não for bem, outros podem compensar.',
      },
    ],
  }
};


interface OnboardingQuizProps {
  onComplete: () => void;
  quizType: 'fixedIncome' | 'stockMarket';
}

const OnboardingQuiz: React.FC<OnboardingQuizProps> = ({ onComplete, quizType }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);

  const quizData = quizzes[quizType];
  const currentQuestion = quizData.questions[currentQuestionIndex];
  const isQuizFinished = currentQuestionIndex >= quizData.questions.length;

  const handleAnswerSelect = (index: number) => {
    if (selectedAnswer !== null) return;

    setSelectedAnswer(index);
    setShowExplanation(true);
    if (index === currentQuestion.correctAnswer) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    setSelectedAnswer(null);
    setShowExplanation(false);
    setCurrentQuestionIndex(i => i + 1);
  };
  
  const progressPercentage = (currentQuestionIndex / quizData.questions.length) * 100;

  if (isQuizFinished) {
    return (
        <div className="flex flex-col items-center justify-center w-full h-full p-4 animate-fade-in">
            <Card className="text-center max-w-lg w-full">
                <Award className="h-20 w-20 text-yellow-400 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-gray-800 dark:text-slate-100 mb-2">Parabéns!</h1>
                <p className="text-gray-600 dark:text-slate-300 mb-6">Você completou o quiz de preparação e está pronto para começar sua jornada neste simulador!</p>
                <div className="bg-blue-50 dark:bg-slate-700 p-4 rounded-lg mb-6">
                    <p className="text-lg font-semibold text-blue-800 dark:text-blue-200">Sua pontuação: {score} de {quizData.questions.length}</p>
                    <p className="text-sm text-blue-700 dark:text-blue-300">Lembre-se: o objetivo é aprender, não acertar tudo de primeira.</p>
                </div>
                <Button onClick={onComplete} className="w-full text-lg">
                    Começar a Simular!
                </Button>
            </Card>
        </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-4">
      <Card className="max-w-2xl w-full">
         <h2 className="text-2xl font-bold text-gray-800 dark:text-slate-100 text-center mb-4">{quizData.title}</h2>
        <div className="mb-6">
          <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2">Passo {currentQuestionIndex + 1} de {quizData.questions.length}</p>
          <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2.5">
            <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${progressPercentage}%` }}></div>
          </div>
        </div>
        
        <div className="flex items-start space-x-4 mb-6">
            <div className="flex-shrink-0 pt-1">{currentQuestion.icon}</div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-slate-200">{currentQuestion.question}</h3>
        </div>

        <div className="space-y-3 mb-6">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedAnswer === index;
            const isCorrect = currentQuestion.correctAnswer === index;
            
            let buttonClass = 'border-gray-300 dark:border-slate-600 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300';
            if(selectedAnswer !== null) {
                if(isCorrect) {
                    buttonClass = 'bg-green-100 dark:bg-green-900/40 border-green-500 text-green-800 dark:text-green-300';
                } else if (isSelected && !isCorrect) {
                    buttonClass = 'bg-red-100 dark:bg-red-900/40 border-red-500 text-red-800 dark:text-red-300';
                } else {
                    buttonClass = 'border-gray-300 dark:border-slate-700 text-gray-500 dark:text-slate-500 opacity-70';
                }
            }

            return (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                disabled={selectedAnswer !== null}
                className={`w-full text-left p-4 border-2 rounded-lg transition-all flex items-center justify-between ${buttonClass}`}
              >
                <span>{option}</span>
                {selectedAnswer !== null && isCorrect && <CheckCircle className="h-5 w-5 text-green-500" />}
                {selectedAnswer !== null && isSelected && !isCorrect && <XCircle className="h-5 w-5 text-red-500" />}
              </button>
            );
          })}
        </div>

        {showExplanation && (
          <div className="bg-blue-50 dark:bg-slate-700/70 border-l-4 border-blue-400 dark:border-blue-500 p-4 rounded-r-lg mb-6 animate-fade-in">
            <p className="text-blue-800 dark:text-blue-300">{currentQuestion.explanation}</p>
          </div>
        )}

        {showExplanation && (
          <Button onClick={handleNext} className="w-full">
            Próximo
          </Button>
        )}
      </Card>
    </div>
  );
};

export default OnboardingQuiz;