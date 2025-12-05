
import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import { getInvestmentInsight } from '../services/geminiService';
import Spinner from './common/Spinner';
import { AIAssistantProps } from '../types';

const AIAssistant: React.FC<AIAssistantProps> = ({ prompt, trigger }) => {
  const [insight, setInsight] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchInsight = useCallback(async () => {
    if (!prompt) return;
    setIsLoading(true);
    setInsight('');
    try {
      const result = await getInvestmentInsight(prompt);
      setInsight(result);
    } catch (error) {
      console.error(error);
      setInsight("Houve um problema ao buscar o insight. Por favor, tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }, [prompt]);

  useEffect(() => {
    if (trigger) {
      fetchInsight();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  const formatInsight = (text: string) => {
    return text.split('\n').map((paragraph, index) => (
      <p key={index} className="mb-2">{paragraph}</p>
    ));
  };


  return (
    <div className="mt-6 bg-blue-50 dark:bg-slate-800/50 border-l-4 border-blue-500 p-4 rounded-r-lg">
      <div className="flex items-center mb-2">
        <Sparkles className="h-6 w-6 text-blue-500 dark:text-blue-400 mr-3" />
        <h3 className="text-lg font-bold text-blue-800 dark:text-blue-300">Geni, seu Assistente IA</h3>
      </div>
      <div className="text-gray-700 dark:text-slate-300">
        {isLoading && <Spinner />}
        {!isLoading && insight && <div>{formatInsight(insight)}</div>}
        {!isLoading && !insight && <p className="dark:text-slate-400">Simule um investimento para receber dicas personalizadas!</p>}
      </div>
    </div>
  );
};

export default AIAssistant;