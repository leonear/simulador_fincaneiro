// typescript
// pages/Profile.tsx

import React, { useState, useEffect } from 'react';
import Card from '../components/common/Card';
import { loadStockState, loadAchievements, loadXp } from '../services/gameState';
import { achievementsList } from '../data/achievements';
import { calculateLevelInfo } from '../utils/levelingSystem';
import { LevelInfo } from '../types';
import { Wallet, Briefcase, BarChart, Award, CheckCircle, Star, ChevronsUp } from 'lucide-react';
import { fetchLatestPriceForTicker, initializeHistoricalData } from '../services/brapi';

const KNOWN_STOCKS = [
  { id: '1', ticker: 'PETR4', name: 'Petrobras' },
  { id: '2', ticker: 'VALE3', name: 'Vale' },
  { id: '3', ticker: 'ITUB4', name: 'Itaú Unibanco' },
];

const Profile: React.FC = () => {
    const [cash, setCash] = useState(10000); // Default cash
    const [portfolioValue, setPortfolioValue] = useState(0);
    const [xp, setXp] = useState(0);
    const [unlockedAchievements, setUnlockedAchievements] = useState(loadAchievements());
    const [loading, setLoading] = useState(true);
    const [levelInfo, setLevelInfo] = useState<LevelInfo>(calculateLevelInfo(0));

    useEffect(() => {
        const init = async () => {
            const stockState = loadStockState();
            const loadedXp = loadXp();
            setXp(loadedXp);
            setLevelInfo(calculateLevelInfo(loadedXp));

            // Inicializa históricos para os tickers conhecidos (não é obrigatório, mas melhora chances de ter preços atuais)
            const tickers = KNOWN_STOCKS.map(s => s.ticker);
            try {
                await initializeHistoricalData(tickers);
            } catch (e) {
                // ignore, fallback para preços médios
                console.warn("Falha ao inicializar históricos:", e);
            }

            if (stockState) {
                setCash(stockState.cash);

                // Recalculate portfolio value using BRAPI service when possible
                let liveValue = 0;
                for (const p of stockState.portfolio) {
                    const mapped = KNOWN_STOCKS.find(s => s.id === p.stockId);
                    if (mapped) {
                        try {
                            const res = await fetchLatestPriceForTicker(mapped.ticker);
                            const currentPrice = res?.price ?? p.avgPrice;
                            liveValue += currentPrice * p.quantity;
                        } catch (err) {
                            // fallback para avgPrice em erro
                            liveValue += p.avgPrice * p.quantity;
                        }
                    } else {
                        // se não achou mapeamento, usar avgPrice salvo
                        liveValue += p.avgPrice * p.quantity;
                    }
                }

                setPortfolioValue(liveValue);
            } else {
                 // Handle case where there's no saved state
                 setCash(10000);
                 setPortfolioValue(0);
            }
            setLoading(false);
        };

        init();
    }, []);

    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    }

    const totalPatrimony = cash + portfolioValue;

    if (loading) {
      return (
        <div className="flex items-center justify-center h-full">
          <p className="text-slate-500">Carregando perfil...</p>
        </div>
      );
    }

    return (
        <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-slate-100 mb-8">Meu Perfil</h1>

            <Card className="mb-8">
                <div className="flex items-center gap-4 mb-3">
                    <div className="p-3 bg-indigo-100 dark:bg-indigo-500/10 rounded-lg"><ChevronsUp className="h-7 w-7 text-indigo-600 dark:text-indigo-400" /></div>
                    <div>
                        <p className="text-sm text-gray-600 dark:text-slate-400">Nível {levelInfo.level}</p>
                        <p className="text-2xl font-bold text-gray-800 dark:text-slate-200">{levelInfo.levelTitle}</p>
                    </div>
                </div>
                <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2.5">
                    <div className="bg-indigo-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${levelInfo.progress}%` }}></div>
                </div>
                <div className="text-xs text-right text-slate-500 mt-1.5">
                    {levelInfo.xpInCurrentLevel} / {levelInfo.xpForNextLevel} XP
                </div>
            </Card>

            <h2 className="text-xl font-bold text-gray-800 dark:text-slate-200 mb-4">Minhas Estatísticas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card className="flex items-center gap-4">
                    <div className="p-3 bg-yellow-100 dark:bg-yellow-500/10 rounded-lg"><Star className="h-7 w-7 text-yellow-600 dark:text-yellow-400" /></div>
                    <div>
                        <p className="text-sm text-gray-600 dark:text-slate-400">Pontos de Exp.</p>
                        <p className="text-2xl font-bold text-gray-800 dark:text-slate-200">{xp} XP</p>
                    </div>
                </Card>
                <Card className="flex items-center gap-4">
                    <div className="p-3 bg-green-100 dark:bg-green-500/10 rounded-lg"><Wallet className="h-7 w-7 text-green-600 dark:text-green-400" /></div>
                    <div>
                        <p className="text-sm text-gray-600 dark:text-slate-400">Saldo em Caixa</p>
                        <p className="text-2xl font-bold text-gray-800 dark:text-slate-200">{formatCurrency(cash)}</p>
                    </div>
                </Card>
                <Card className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 dark:bg-blue-500/10 rounded-lg"><Briefcase className="h-7 w-7 text-blue-600 dark:text-blue-400" /></div>
                    <div>
                        <p className="text-sm text-gray-600 dark:text-slate-400">Em Ações</p>
                        <p className="text-2xl font-bold text-gray-800 dark:text-slate-200">{formatCurrency(portfolioValue)}</p>
                    </div>
                </Card>
                <Card className="flex items-center gap-4">
                     <div className="p-3 bg-purple-100 dark:bg-purple-500/10 rounded-lg"><BarChart className="h-7 w-7 text-purple-600 dark:text-purple-400" /></div>
                    <div>
                        <p className="text-sm text-gray-600 dark:text-slate-400">Total</p>
                        <p className="text-2xl font-bold text-gray-800 dark:text-slate-200">{formatCurrency(totalPatrimony)}</p>
                    </div>
                </Card>
            </div>

            <Card>
                <div className="flex items-center mb-5">
                    <Award className="h-6 w-6 text-yellow-500 mr-3" />
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-slate-200">Conquistas</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {achievementsList.map(ach => {
                        const isUnlocked = unlockedAchievements[ach.id];
                        const Icon = ach.icon;
                        return (
                            <div key={ach.id} className={`p-4 rounded-xl transition-all ${isUnlocked ? 'bg-gray-50 dark:bg-slate-700' : 'bg-gray-50 dark:bg-slate-700/50 opacity-60'}`}>
                                <div className="flex items-start gap-4">
                                    <Icon className={`h-8 w-8 mt-1 flex-shrink-0 ${isUnlocked ? 'text-green-500' : 'text-gray-400'}`} />
                                    <div>
                                        <h3 className={`font-bold ${isUnlocked ? 'text-gray-800 dark:text-slate-200' : 'text-gray-600 dark:text-slate-400'}`}>{ach.title}</h3>
                                        <p className="text-sm text-gray-500 dark:text-slate-400">{ach.description}</p>
                                    </div>
                                    {isUnlocked && <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </Card>
        </div>
    );
};

export default Profile;
