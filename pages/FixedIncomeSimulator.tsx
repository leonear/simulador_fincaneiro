import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import InvestmentChart from '../components/InvestmentChart';
import AIAssistant from '../components/AIAssistant';
import OnboardingQuiz from './OnboardingQuiz';
import Spinner from '../components/common/Spinner';
import { SimulationResult, InvestmentType } from '../types';
import { PiggyBank, MinusCircle, PlusCircle, TrendingUp, Landmark, BarChart, Banknote } from 'lucide-react';

const FixedIncomeSimulator: React.FC = () => {
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  const [initialAmount, setInitialAmount] = useState('1000');
  const [monthlyAmount, setMonthlyAmount] = useState('200');
  const [years, setYears] = useState('5');
  const [rate, setRate] = useState('10.75');
  const [inflationRate, setInflationRate] = useState('4.5');
  const [investmentType, setInvestmentType] = useState<InvestmentType>(InvestmentType.CDB);

  const [results, setResults] = useState<SimulationResult[]>([]);
  const [summary, setSummary] = useState<{ finalGross: number; finalNet: number; totalInvested: number; grossProfit: number; taxAmount: number; realGain: number; } | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [simulationCount, setSimulationCount] = useState(0);

  useEffect(() => {
    const completed = localStorage.getItem('investasim-quiz-fixed-income-completed') === 'true';
    setQuizCompleted(completed);
    setLoading(false);
  }, []);
  
  const handleQuizComplete = () => {
    localStorage.setItem('investasim-quiz-fixed-income-completed', 'true');
    setQuizCompleted(true);
  };

  const getTaxRate = (durationYears: number): number => {
    if(investmentType === InvestmentType.LCA) return 0; // LCA is tax-exempt
    if (durationYears <= 0.5) return 0.225; // Up to 180 days
    if (durationYears <= 1) return 0.20;   // 181 to 360 days
    if (durationYears <= 2) return 0.175;  // 361 to 720 days
    return 0.15; // Above 720 days
  };

  const handleSimulate = () => {
    const initial = parseFloat(initialAmount) || 0;
    const monthly = parseFloat(monthlyAmount) || 0;
    const duration = parseInt(years, 10) || 0;
    const annualRate = parseFloat(rate) / 100;
    const annualInflation = parseFloat(inflationRate) / 100;

    const monthlyRate = Math.pow(1 + annualRate, 1/12) - 1;
    const taxRate = getTaxRate(duration);

    let grossAmount = initial;
    let totalInvested = initial;
    const simulationData: Omit<SimulationResult, 'netAmount'>[] = [{ year: 0, totalInvested, grossAmount }];

    for (let year = 1; year <= duration; year++) {
      for (let month = 1; month <= 12; month++) {
        grossAmount += monthly;
        totalInvested += monthly;
        grossAmount *= (1 + monthlyRate);
      }
      simulationData.push({ year, totalInvested, grossAmount });
    }
    
    const finalResult = simulationData[simulationData.length - 1];
    const grossProfit = finalResult.grossAmount - finalResult.totalInvested;
    const taxAmount = grossProfit * taxRate;
    const netProfit = grossProfit - taxAmount;
    const finalNet = finalResult.totalInvested + netProfit;

    const totalInflation = Math.pow(1 + annualInflation, duration) - 1;
    const moneyCorrectedByInflation = finalResult.totalInvested * (1 + totalInflation);
    const realGain = finalNet - moneyCorrectedByInflation;

    const fullSimulationData = simulationData.map(dataPoint => {
        const currentTaxRate = getTaxRate(dataPoint.year);
        const currentGrossProfit = dataPoint.grossAmount - dataPoint.totalInvested;
        const currentTaxAmount = currentGrossProfit * currentTaxRate;
        const netAmount = dataPoint.grossAmount - currentTaxAmount;
        return { ...dataPoint, netAmount };
    });

    setResults(fullSimulationData);
    setSummary({ finalGross: finalResult.grossAmount, finalNet, totalInvested: finalResult.totalInvested, grossProfit, taxAmount, realGain });
    
    setAiPrompt(`
      Acabei de fazer uma simulação de Renda Fixa em um(a) ${investmentType}.
      - Duração: ${duration} anos
      - Valor Final Bruto: ${formatCurrency(finalResult.grossAmount)}
      - Valor Final Líquido (após IR): ${formatCurrency(finalNet)}
      - Imposto de Renda (estimado): ${formatCurrency(taxAmount)}
      - Ganho Real (acima da inflação de ${inflationRate}% a.a.): ${formatCurrency(realGain)}
      
      Minha meta é aprender sobre investimentos. Com base nesses resultados, me dê uma análise curta e encorajadora em 2 parágrafos. Explique de forma simples a diferença entre o ganho bruto e o líquido e a importância do ganho real. Finalize com uma dica do que posso mudar na simulação para entender melhor os conceitos (ex: prazo, tipo de investimento).
    `);
    setSimulationCount(prev => prev + 1);
  };
  
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  const SummaryCard: React.FC<{icon: React.ElementType, title: string, value: string, colorClass: string}> = ({ icon: Icon, title, value, colorClass }) => (
    <div className="bg-gray-50 dark:bg-slate-700/50 p-4 rounded-xl flex items-center">
        <div className={`p-2 mr-4 rounded-full bg-opacity-10 ${colorClass.replace('text-', 'bg-')}`}>
            <Icon className={`h-6 w-6 ${colorClass}`} />
        </div>
        <div>
            <p className="text-sm text-gray-600 dark:text-slate-400">{title}</p>
            <p className="text-lg font-bold text-gray-800 dark:text-slate-200">{value}</p>
        </div>
    </div>
  );

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Spinner /></div>;
  }

  if (!quizCompleted) {
    return <OnboardingQuiz quizType="fixedIncome" onComplete={handleQuizComplete} />;
  }

  return (
    <div>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-slate-100 mb-8">Renda Fixa</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 flex flex-col gap-8">
            <Card>
              <h2 className="text-xl font-bold text-gray-800 dark:text-slate-200 mb-6">Simulador</h2>
              <div className="space-y-5">
                <Input label="Valor Inicial (R$)" id="initialAmount" type="number" value={initialAmount} onChange={e => setInitialAmount(e.target.value)} />
                <Input label="Aporte Mensal (R$)" id="monthlyAmount" type="number" value={monthlyAmount} onChange={e => setMonthlyAmount(e.target.value)} />
                <Input label="Prazo (Anos)" id="years" type="number" value={years} onChange={e => setYears(e.target.value)} />
                <Input label="Taxa Anual Bruta (%)" id="rate" type="number" value={rate} onChange={e => setRate(e.target.value)} />
                <Input label="Inflação Anual Projetada (%)" id="inflationRate" type="number" value={inflationRate} onChange={e => setInflationRate(e.target.value)} />
                <div>
                  <label htmlFor="investmentType" className="block text-sm font-medium text-gray-600 dark:text-slate-400 mb-2">Tipo de Investimento</label>
                  <select id="investmentType" value={investmentType} onChange={e => setInvestmentType(e.target.value as InvestmentType)} className="w-full px-4 py-3 bg-gray-100 dark:bg-slate-700 border-transparent text-gray-800 dark:text-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:outline-none transition-shadow">
                    {Object.values(InvestmentType).map(type => <option key={type} value={type}>{type}</option>)}
                  </select>
                </div>
                <Button onClick={handleSimulate} className="w-full !mt-6">Simular</Button>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-8">
            <Card>
              {results.length > 0 && summary ? (
                <div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-slate-200 mb-4">Projeção do Investimento</h3>
                  <InvestmentChart data={results} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                      <SummaryCard icon={PiggyBank} title="Total Investido" value={formatCurrency(summary.totalInvested)} colorClass="text-gray-400" />
                      <SummaryCard icon={PlusCircle} title="Juros Brutos" value={formatCurrency(summary.grossProfit)} colorClass="text-green-400" />
                      <SummaryCard icon={MinusCircle} title="IR Estimado" value={formatCurrency(summary.taxAmount)} colorClass="text-red-400" />
                      <SummaryCard icon={TrendingUp} title="Ganho Real" value={formatCurrency(summary.realGain)} colorClass="text-purple-400" />
                      <SummaryCard icon={Banknote} title="Valor Final Bruto" value={formatCurrency(summary.finalGross)} colorClass="text-blue-400" />
                      <SummaryCard icon={Landmark} title="Valor Final Líquido" value={formatCurrency(summary.finalNet)} colorClass="text-teal-400" />
                  </div>
                </div>
              ) : (
                <div className="text-center py-20">
                  <BarChart className="h-16 w-16 mx-auto text-gray-300 dark:text-slate-600 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-700 dark:text-slate-300">Preencha os dados e simule</h3>
                  <p className="text-gray-500 dark:text-slate-400 mt-2">Veja a projeção do seu patrimônio futuro aqui.</p>
                </div>
              )}
            </Card>
            <AIAssistant prompt={aiPrompt} trigger={simulationCount} />
          </div>
        </div>
    </div>
  );
};

export default FixedIncomeSimulator;