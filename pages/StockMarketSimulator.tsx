import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Stock, PortfolioStock, NotificationInfo } from '../types';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import AIAssistant from '../components/AIAssistant';
import OnboardingQuiz from './OnboardingQuiz';
import Spinner from '../components/common/Spinner';
import Notification from '../components/Notification';
import { achievementsList, checkAndUnlockAchievement } from '../data/achievements';
import { loadStockState, saveStockState, loadAchievements, saveAchievements, loadXp, saveXp } from '../services/gameState';
import { calculateLevelInfo } from '../utils/levelingSystem';
import { TrendingUp, TrendingDown, Wallet, Briefcase, Award, Zap, Gift, LineChart as LineChartIcon, BarChart3, Clock, Info } from 'lucide-react';
import {
    fetchLatestPriceForTicker,
    initializeHistoricalData,
    advanceTime
} from '../services/brapi';

interface LimitOrder {
    id: string;
    stockId: string;
    type: 'buy' | 'sell';
    quantity: number;
    limitPrice: number;
    createdAt: number;
}

interface TechnicalIndicators {
    sma20: number;
    sma5: number;
    rsi: number;
    upperBand: number;
    lowerBand: number;
    currentPrice: number;
}

const REAL_STOCK_TICKERS = [
    { ticker: 'PETR4', name: 'Petrobras', sector: 'Petróleo e Gás' },
    { ticker: 'VALE3', name: 'Vale', sector: 'Mineração' },
    { ticker: 'ITUB4', name: 'Itaú Unibanco', sector: 'Financeiro' },
];

const MARKET_EVENTS = [
    { message: 'Banco Central anuncia corte na taxa Selic', impact: 0.03, sectors: ['Financeiro'] },
    { message: 'Descoberta de nova reserva de petróleo', impact: 0.05, sectors: ['Petróleo e Gás'] },
    { message: 'Queda no preço do minério de ferro', impact: -0.04, sectors: ['Mineração'] },
    { message: 'Notícias positivas do setor bancário', impact: 0.02, sectors: ['Financeiro'] },
    { message: 'Tensões geopolíticas afetam commodities', impact: -0.03, sectors: ['Mineração', 'Petróleo e Gás'] },
];

const StockMarketSimulator: React.FC = () => {
    const [quizCompleted, setQuizCompleted] = useState(false);
    const [loading, setLoading] = useState(true);

    const [stocks, setStocks] = useState<Stock[]>([]);
    const stocksRef = useRef<Stock[]>([]);
    const [portfolio, setPortfolio] = useState<PortfolioStock[]>([]);
    const [cash, setCash] = useState(10000);
    const [aiPrompt, setAiPrompt] = useState('');
    const [tradeCount, setTradeCount] = useState(0);
    const [day, setDay] = useState(0);
    const [xp, setXp] = useState(0);

    const [showLimitOrderFor, setShowLimitOrderFor] = useState<string | null>(null);
    const [limitPrices, setLimitPrices] = useState<Record<string, number>>({});
    const [notifications, setNotifications] = useState<NotificationInfo[]>([]);
    const [unlockedAchievements, setUnlockedAchievements] = useState(loadAchievements());
    const [limitOrders, setLimitOrders] = useState<LimitOrder[]>([]);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const apiIndexRef = useRef(0);

    useEffect(() => { stocksRef.current = stocks; }, [stocks]);

    const addNotification = useCallback((message: string, type: NotificationInfo['type'], icon: NotificationInfo['icon']) => {
        const newNotification: NotificationInfo = { id: Date.now().toString(), message, type, icon };
        setNotifications(prev => [newNotification, ...prev].slice(0, 5));
    }, []);

    // Função para calcular indicadores técnicos
    const calculateTechnicalIndicators = (history: number[]): TechnicalIndicators | null => {
        if (history.length < 20) return null;

        const currentPrice = history[history.length - 1];

        // Média Móvel Simples (20 períodos)
        const sma20 = history.slice(-20).reduce((sum, price) => sum + price, 0) / 20;

        // Média Móvel Simples (5 períodos)
        const sma5 = history.slice(-5).reduce((sum, price) => sum + price, 0) / 5;

        // RSI (Índice de Força Relativa) - últimos 14 períodos
        const rsiPeriods = Math.min(14, history.length - 1);
        const changes = [];
        for (let i = history.length - rsiPeriods; i < history.length; i++) {
            changes.push(history[i] - history[i - 1]);
        }

        const gains = changes.filter(change => change > 0);
        const losses = changes.filter(change => change < 0).map(loss => Math.abs(loss));

        const avgGain = gains.length > 0 ? gains.reduce((sum, gain) => sum + gain, 0) / rsiPeriods : 0;
        const avgLoss = losses.length > 0 ? losses.reduce((sum, loss) => sum + loss, 0) / rsiPeriods : 0;
        const rsi = avgLoss === 0 ? 100 : 100 - (100 / (1 + (avgGain / avgLoss)));

        // Bollinger Bands
        const variance = history.slice(-20).reduce((sum, price) => sum + Math.pow(price - sma20, 2), 0) / 20;
        const stdDev = Math.sqrt(variance);
        const upperBand = sma20 + (2 * stdDev);
        const lowerBand = sma20 - (2 * stdDev);

        return {
            sma20,
            sma5,
            rsi,
            upperBand,
            lowerBand,
            currentPrice
        };
    };
    // Componente de indicadores técnicos
    const TechnicalIndicators: React.FC<{ stock: Stock }> = ({ stock }) => {
        const indicators = calculateTechnicalIndicators(stock.history);
        if (!indicators) {
            return (
                <div className="text-xs text-gray-400 p-2">
                    Dados insuficientes (mín. 20 pontos) - Histórico atual: {stock.history.length}
                </div>
            );
        }

        const getRSISignal = (rsi: number) => {
            if (rsi > 70) return { text: 'Sobrecomprado', color: 'text-red-500', signal: 'VENDA' };
            if (rsi < 30) return { text: 'Sobrevendido', color: 'text-green-500', signal: 'COMPRA' };
            return { text: 'Neutro', color: 'text-yellow-500', signal: 'AGUARDAR' };
        };

        const getBollingerSignal = () => {
            if (indicators.currentPrice > indicators.upperBand) {
                return { text: 'Acima da banda superior', color: 'text-red-500', signal: 'VENDA' };
            }
            if (indicators.currentPrice < indicators.lowerBand) {
                return { text: 'Abaixo da banda inferior', color: 'text-green-500', signal: 'COMPRA' };
            }
            return { text: 'Entre as bandas', color: 'text-blue-500', signal: 'NEUTRO' };
        };

        const getTrendSignal = () => {
            if (indicators.sma5 > indicators.sma20) {
                return { text: 'Tendência de alta', color: 'text-green-500', signal: 'ALTA' };
            }
            if (indicators.sma5 < indicators.sma20) {
                return { text: 'Tendência de baixa', color: 'text-red-500', signal: 'BAIXA' };
            }
            return { text: 'Sem tendência clara', color: 'text-gray-500', signal: 'LATERAL' };
        };

        const rsiSignal = getRSISignal(indicators.rsi);
        const bollingerSignal = getBollingerSignal();
        const trendSignal = getTrendSignal();

        return (
            <div className="text-xs space-y-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
                {/* Informação do histórico */}
                <div className="text-xs text-gray-500 dark:text-slate-400 mb-2">
                    Histórico: {stock.history.length} pontos
                </div>

                {/* Médias Móveis */}
                <div className="space-y-1">
                    <h5 className="font-semibold">Médias Móveis</h5>
                    <div className="flex justify-between">
                        <span>SMA 5:</span>
                        <span className="font-medium">{formatCurrency(indicators.sma5)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>SMA 20:</span>
                        <span className="font-medium">{formatCurrency(indicators.sma20)}</span>
                    </div>
                    <div className={`text-xs ${trendSignal.color} font-medium`}>
                        {trendSignal.text} ({trendSignal.signal})
                    </div>
                </div>

                {/* RSI */}
                <div className="space-y-1">
                    <h5 className="font-semibold">RSI (14 períodos)</h5>
                    <div className="flex justify-between">
                        <span>Valor:</span>
                        <span className={`font-medium ${rsiSignal.color}`}>
                        {indicators.rsi.toFixed(1)}
                    </span>
                    </div>
                    <div className={`text-xs ${rsiSignal.color} font-medium`}>
                        {rsiSignal.text} ({rsiSignal.signal})
                    </div>
                </div>

                {/* Bollinger Bands */}
                <div className="space-y-1">
                    <h5 className="font-semibold">Bollinger Bands</h5>
                    <div className="flex justify-between text-xs">
                        <span>Superior:</span>
                        <span>{formatCurrency(indicators.upperBand)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                        <span>Atual:</span>
                        <span className="font-medium">{formatCurrency(indicators.currentPrice)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                        <span>Inferior:</span>
                        <span>{formatCurrency(indicators.lowerBand)}</span>
                    </div>
                    <div className={`text-xs ${bollingerSignal.color} font-medium`}>
                        {bollingerSignal.text} ({bollingerSignal.signal})
                    </div>
                </div>

                {/* Resumo do Sinal */}
                <div className="pt-2 border-t border-gray-200 dark:border-slate-600">
                    <h5 className="font-semibold mb-1">Resumo</h5>
                    <div className="text-xs space-y-1">
                        <div>RSI: <span className={rsiSignal.color}>{rsiSignal.signal}</span></div>
                        <div>Bandas: <span className={bollingerSignal.color}>{bollingerSignal.signal}</span></div>
                        <div>Tendência: <span className={trendSignal.color}>{trendSignal.signal}</span></div>
                    </div>
                </div>
            </div>
        );
    };

    // Componente de tooltip educacional
    const TutorialTooltip: React.FC<{ concept: string; children: React.ReactNode }> = ({ concept, children }) => {
        const [showTooltip, setShowTooltip] = useState(false);

        const concepts: Record<string, string> = {
            rsi: "RSI (Índice de Força Relativa): Indica se uma ação está sobrecomprada (>70) ou sobrevendida (<30)",
            sma: "Média Móvel Simples: Mostra a tendência média do preço em um período específico",
            diversification: "Diversificação: Espalhar investimentos entre diferentes setores reduz o risco",
            limitOrder: "Ordem Limitada: Define um preço específico para comprar ou vender automaticamente"
        };

        return (
            <div className="relative inline-block">
                <div
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                    className="cursor-help"
                >
                    {children}
                </div>
                {showTooltip && (
                    <div className="absolute z-10 p-2 bg-gray-800 text-white text-xs rounded shadow-lg max-w-xs bottom-full mb-2">
                        {concepts[concept]}
                    </div>
                )}
            </div>
        );
    };

    // Análise de performance
    const PerformanceAnalysis: React.FC = () => {
        const calculatePerformance = () => {
            const currentValue = cash + getPortfolioValue();
            const initialInvestment = 10000;
            const totalReturn = ((currentValue - initialInvestment) / initialInvestment) * 100;

            return { totalReturn, currentValue };
        };

        const { totalReturn, currentValue } = calculatePerformance();

        return (
            <Card>
                <h3 className="text-lg font-bold mb-4 text-gray-800 dark:text-slate-200">Análise de Performance</h3>
                <div className="space-y-3">
                    <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-slate-400">Patrimônio Total:</span>
                        <span className="font-bold text-gray-900 dark:text-slate-100">{formatCurrency(currentValue)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-slate-400">Retorno Total:</span>
                        <span className={`font-bold ${totalReturn >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {totalReturn.toFixed(2)}%
            </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-slate-400">Tempo de Simulação:</span>
                        <span className="text-gray-900 dark:text-slate-100">{day} dias</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-slate-400">Diversificação:</span>
                        <span className="text-gray-900 dark:text-slate-100">{portfolio.length} ações</span>
                    </div>
                </div>
            </Card>
        );
    };

    // Criar ordem limitada
    const createLimitOrder = (stockId: string, quantity: number, type: 'buy' | 'sell', limitPrice: number) => {
        const order: LimitOrder = {
            id: Date.now().toString(),
            stockId,
            type,
            quantity,
            limitPrice,
            createdAt: Date.now()
        };
        setLimitOrders(prev => [...prev, order]);
        addNotification(`Ordem ${type === 'buy' ? 'de compra' : 'de venda'} criada!`, 'info', Clock);
    };

    // Verificar e executar ordens limitadas
    const checkLimitOrders = useCallback(() => {
        limitOrders.forEach(order => {
            const stock = stocks.find(s => s.id === order.stockId);
            if (!stock) return;

            const shouldExecute = order.type === 'buy'
                ? stock.price <= order.limitPrice
                : stock.price >= order.limitPrice;

            if (shouldExecute) {
                handleTrade(order.stockId, order.quantity, order.type);
                setLimitOrders(prev => prev.filter(o => o.id !== order.id));
                addNotification(`Ordem ${order.type === 'buy' ? 'de compra' : 'de venda'} executada!`, 'success', Zap);
            }
        });
    }, [limitOrders, stocks]);

    // Triggerar eventos de mercado
    const triggerMarketEvent = useCallback(() => {
        if (Math.random() < 0.05) { // 5% de chance por tick
            const event = MARKET_EVENTS[Math.floor(Math.random() * MARKET_EVENTS.length)];

            addNotification(`📰 ${event.message}`, 'info', LineChartIcon);

            setStocks(prevStocks => prevStocks.map(stock => {
                if (event.sectors.includes(stock.sector)) {
                    const newPrice = Math.max(0.1, stock.price * (1 + event.impact));
                    return {
                        ...stock,
                        price: newPrice,
                        history: [...stock.history, newPrice].slice(-100) // Manter apenas últimos 100 pontos
                    };
                }
                return stock;
            }));
        }
    }, [addNotification]);

    useEffect(() => {
        const completed = localStorage.getItem('investasim-quiz-stock-market-completed') === 'true';
        setQuizCompleted(completed);

        const savedState = loadStockState();
        if (savedState) {
            setPortfolio(savedState.portfolio);
            setCash(savedState.cash);
        }
        setXp(loadXp());

        const initialStockData: Stock[] = REAL_STOCK_TICKERS.map((s, i) => ({
            id: String(i + 1),
            ticker: s.ticker,
            name: s.name,
            sector: s.sector,
            price: 0,
            history: [],
            dividendYield: 0.01,
        }));

        setStocks(initialStockData);
        stocksRef.current = initialStockData;

        const tickers = REAL_STOCK_TICKERS.map(s => s.ticker);
        initializeHistoricalData(tickers).then(success => {
            if (success) {
                setLoading(false);
                addNotification("Dados históricos carregados com sucesso!", 'success', Zap);
            } else {
                addNotification("Erro ao carregar dados históricos.", 'error', Zap);
            }
        });
    }, [addNotification]);

    const fetchPriceData = useCallback(
        async (ticker: string): Promise<{ price: number; history: number[] } | null> => {
            try {
                const res = await fetchLatestPriceForTicker(ticker);
                return res ?? null;
            } catch {
                return null;
            }
        },
        []
    );

    useEffect(() => {
        if (loading || stocks.length === 0) return;
        let mounted = true;

        const gameTick = setInterval(async () => {
            if (!mounted) return;

            advanceTime();
            triggerMarketEvent();

            const currentStocks = stocksRef.current;
            if (currentStocks.length === 0) return;

            const promises = currentStocks.map(async (stock) => {
                const fetchedData = await fetchLatestPriceForTicker(stock.ticker);
                return { stockId: stock.id, data: fetchedData };
            });

            const results = await Promise.all(promises);

            const newStocks = currentStocks.map(stock => {
                const result = results.find(r => r.stockId === stock.id);
                if (result?.data) {
                    return {
                        ...stock,
                        price: result.data.price,
                        history: result.data.history.slice(-100) // Manter apenas últimos 100 pontos
                    };
                }
                return stock;
            });

            setStocks(newStocks);
            setDay(prev => prev + 1);
        }, 3000);

        return () => {
            mounted = false;
            clearInterval(gameTick);
        };
    }, [loading, stocks.length, triggerMarketEvent]);

    // Verificar ordens limitadas sempre que os preços mudarem
    useEffect(() => {
        if (stocks.length > 0 && limitOrders.length > 0) {
            checkLimitOrders();
        }
    }, [stocks, checkLimitOrders]);

    const unlockAchievement = useCallback((achievementId: string) => {
        const achievement = achievementsList.find(a => a.id === achievementId);
        if (achievement && !unlockedAchievements[achievementId]) {
            addNotification(`Conquista: ${achievement.title}! (+${achievement.xp} XP)`, 'success', Award);

            setXp(prevXp => {
                const oldLevelInfo = calculateLevelInfo(prevXp);
                const newXp = prevXp + achievement.xp;
                const newLevelInfo = calculateLevelInfo(newXp);
                if (newLevelInfo.level > oldLevelInfo.level) {
                    addNotification(`Você subiu para o Nível ${newLevelInfo.level}: ${newLevelInfo.levelTitle}!`, 'success', Award);
                }
                saveXp(newXp);
                return newXp;
            });

            const newUnlockedState = { ...unlockedAchievements, [achievementId]: true };
            setUnlockedAchievements(newUnlockedState);
            saveAchievements(newUnlockedState);
        }
    }, [unlockedAchievements, addNotification]);

    useEffect(() => {
        if (day > 0 && day % 30 === 0) {
            let totalDividends = 0;
            let paid = false;
            portfolio.forEach(ps => {
                const stock = stocks.find(s => s.id === ps.stockId);
                if (stock && stock.dividendYield && ps.quantity > 0) {
                    const dividendPerShare = stock.price * stock.dividendYield;
                    totalDividends += dividendPerShare * ps.quantity;
                    paid = true;
                }
            });
            if (paid) {
                setCash(prev => prev + totalDividends);
                addNotification(`Você recebeu ${formatCurrency(totalDividends)} em dividendos!`, 'success', Gift);
                unlockAchievement('dividend_earner');
            }
        }
    }, [day, portfolio, stocks, unlockAchievement, addNotification]);

    useEffect(() => {
        if (loading) return;
        saveStockState({ portfolio, cash });

        const newlyUnlocked = checkAndUnlockAchievement({ portfolio, cash, stocks }, unlockedAchievements);
        if (newlyUnlocked) {
            unlockAchievement(newlyUnlocked);
        }
    }, [portfolio, cash, loading, unlockedAchievements, stocks, unlockAchievement]);

    const handleQuizComplete = () => {
        localStorage.setItem('investasim-quiz-stock-market-completed', 'true');
        setQuizCompleted(true);
    };

    const handleTrade = (stockId: string, quantity: number, type: 'buy' | 'sell') => {
        const stock = stocks.find(s => s.id === stockId);
        if (!stock || stock.price <= 0) {
            addNotification("Ação indisponível para negociação no momento.", 'warning', Briefcase);
            return;
        }

        const cost = stock.price * quantity;

        if (type === 'buy') {
            if (cash < cost) {
                addNotification("Saldo insuficiente para comprar!", 'warning', Wallet);
                return;
            }
            setCash(prev => prev - cost);
            const existingStock = portfolio.find(ps => ps.stockId === stockId);
            if (existingStock) {
                const totalQuantity = existingStock.quantity + quantity;
                const totalCost = (existingStock.avgPrice * existingStock.quantity) + cost;
                const newAvgPrice = totalCost / totalQuantity;
                setPortfolio(portfolio.map(ps => ps.stockId === stockId ? { ...ps, quantity: totalQuantity, avgPrice: newAvgPrice } : ps));
            } else {
                setPortfolio([...portfolio, { stockId, quantity, avgPrice: stock.price }]);
            }
        } else {
            const existingStock = portfolio.find(ps => ps.stockId === stockId);
            if (!existingStock || existingStock.quantity < quantity) {
                addNotification("Quantidade de ações insuficiente!", 'warning', Briefcase);
                return;
            }
            setCash(prev => prev + cost);
            const newQuantity = existingStock.quantity - quantity;
            if (newQuantity === 0) {
                setPortfolio(portfolio.filter(ps => ps.stockId !== stockId));
            } else {
                setPortfolio(portfolio.map(ps => ps.stockId === stockId ? { ...ps, quantity: newQuantity } : ps));
            }
        }
        setTradeCount(prev => prev + 1);
    };

    useEffect(() => {
        if (tradeCount > 0) {
            const portfolioValue = getPortfolioValue();
            const totalValue = cash + portfolioValue;
            const diversificationScore = portfolio.length;

            let advice = `Meu patrimônio no simulador é: ${formatCurrency(totalValue)} (Caixa: ${formatCurrency(cash)}, Ações: ${formatCurrency(portfolioValue)}). `;

            if (diversificationScore < 2) {
                advice += "Como coach financeiro, recomendo diversificar sua carteira entre diferentes setores para reduzir riscos. ";
            } else {
                advice += "Parabéns pela carteira diversificada! Continue com paciência e visão de longo prazo. ";
            }

            if (cash > totalValue * 0.5) {
                advice += "Considere investir mais dinheiro que está parado no caixa para combater a inflação.";
            }

            setAiPrompt(advice);
        }
    }, [tradeCount, cash, portfolio]);

    const getPortfolioValue = () => portfolio.reduce((acc, ps) => acc + (stocks.find(s => s.id === ps.stockId)?.price ?? 0) * ps.quantity, 0);
    const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);


    // Atualizar o componente StockRow
    const StockRow: React.FC<{ stock: Stock }> = ({ stock }) => {
        const showLimitOrder = showLimitOrderFor === stock.id;
        const limitPrice = limitPrices[stock.id] || stock.price || 0;

        const updateLimitPrice = (price: number) => {
            setLimitPrices(prev => ({ ...prev, [stock.id]: price }));
        };

        const toggleLimitOrder = () => {
            if (showLimitOrder) {
                setShowLimitOrderFor(null);
            } else {
                setShowLimitOrderFor(stock.id);
                updateLimitPrice(stock.price || 0);
            }
        };

        if (stock.price <= 0) {
            return (
                <div className="grid grid-cols-12 items-center p-4">
                    <div className="col-span-5">
                        <p className="font-bold text-white-000 dark:text-slate-100">{stock.ticker}</p>
                        <p className="text-sm text-gray-500 dark:text-slate-400 truncate">{stock.name}</p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">{stock.sector}</p>
                    </div>
                    <div className="col-span-7 text-sm text-gray-400">Carregando preço...</div>
                </div>
            );
        }

        const prev = stock.history[stock.history.length - 2] ?? stock.price;
        const priceChange = stock.price - prev;
        const isUp = priceChange >= 0;

        return (
            <div className="space-y-2 text-white-000 dark:text-slate-100">
                <div className="grid grid-cols-12 items-center p-4">
                    <div className="col-span-5">
                        <p className="font-bold text-white-000 dark:text-slate-100">{stock.ticker}</p>
                        <p className="text-sm text-gray-500 dark:text-slate-400 truncate">{stock.name}</p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">{stock.sector}</p>
                    </div>
                    <div className={`col-span-3 flex items-center font-semibold ${isUp ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                        {isUp ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
                        {formatCurrency(stock.price)}
                    </div>
                    <div className="col-span-4 flex justify-end items-center space-x-1">
                        <Button onClick={() => handleTrade(stock.id, 1, 'buy')} variant="success" className="px-2 py-1 text-xs !rounded-md">Comprar</Button>
                        <Button onClick={() => handleTrade(stock.id, 1, 'sell')} variant="danger" className="px-2 py-1 text-xs !rounded-md">Vender</Button>
                        <Button onClick={toggleLimitOrder} variant="outline" className="px-2 py-1 text-xs !rounded-md">
                            <Clock className="h-3 w-3" />
                        </Button>
                    </div>
                </div>

                {showAdvanced && <TechnicalIndicators stock={stock} />}

                {showLimitOrder && (
                    <div className="px-4 pb-4 space-y-2">
                        <div className="bg-gray-50 dark:bg-slate-800 p-3 rounded-lg">
                            <TutorialTooltip concept="limitOrder">
                                <h4 className="text-sm font-semibold mb-2 flex items-center text-white-000 dark:text-slate-100">
                                    <Info className="h-4 w-4 mr-1" />
                                    Ordem Limitada
                                </h4>
                            </TutorialTooltip>
                            <div className="flex space-x-2">
                                <input
                                    type="number"
                                    value={limitPrice}
                                    onChange={(e) => updateLimitPrice(Number(e.target.value))}
                                    placeholder="Preço limite"
                                    className="flex-1 text-xs px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200 dark:placeholder-slate-400"
                                    step="0.01"
                                />
                                <Button
                                    onClick={() => {
                                        createLimitOrder(stock.id, 1, 'buy', limitPrice);
                                        setShowLimitOrderFor(null);
                                    }}
                                    variant="success"
                                    className="px-2 py-1 text-xs !rounded-md"
                                >
                                    Comprar
                                </Button>
                                <Button
                                    onClick={() => {
                                        createLimitOrder(stock.id, 1, 'sell', limitPrice);
                                        setShowLimitOrderFor(null);
                                    }}
                                    variant="danger"
                                    className="px-2 py-1 text-xs !rounded-md"
                                >
                                    Vender
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };


    if (loading) {
        return <div className="flex items-center justify-center h-full"><Spinner /></div>;
    }

    if (!quizCompleted) {
        return <OnboardingQuiz quizType="stockMarket" onComplete={handleQuizComplete} />;
    }

    return (
        <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-slate-100 mb-8">Mercado de Ações</h1>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                <div className="lg:col-span-3 flex flex-col gap-8">
                    <div className="relative">
                        <Card>
                            <div className="flex justify-between items-center mb-4 px-4 pt-4">
                                <h2 className="text-xl font-bold text-gray-800 dark:text-slate-200">Mercado (Dados Reais)</h2>
                                <div className="flex items-center space-x-2">
                                    <TutorialTooltip concept="rsi">
                                        <Button
                                            onClick={() => setShowAdvanced(!showAdvanced)}
                                            variant="outline"
                                            className="px-3 py-1 text-xs !rounded-md flex items-center text-white-000 dark:text-slate-100"
                                        >
                                            <BarChart3 className="h-4 w-4 mr-1" />
                                            Indicadores
                                        </Button>
                                    </TutorialTooltip>
                                </div>
                            </div>
                            <div className="divide-y divide-white-000 dark:divide-slate-100">
                                {stocks.map(stock => <StockRow key={stock.id} stock={stock} />)}
                            </div>
                        </Card>
                        <div className="absolute top-2 right-2 w-full max-w-sm z-10 space-y-2 text-white-000 dark:text-slate-100">
                            {notifications.map(n => <Notification key={n.id} {...n} onDismiss={() => setNotifications(prev => prev.filter(item => item.id !== n.id))} />)}
                        </div>
                    </div>

                    {limitOrders.length > 0 && (
                        <Card>
                            <h3 className="text-lg font-bold mb-4 text-gray-800 dark:text-slate-200">Ordens Limitadas Ativas</h3>
                            <div className="space-y-2">
                                {limitOrders.map(order => {
                                    const stock = stocks.find(s => s.id === order.stockId);
                                    return (
                                        <div key={order.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-slate-100 rounded">
                                            <div>
                                                <span className="font-semibold">{stock?.ticker}</span>
                                                <span className={`ml-2 px-2 py-1 text-xs rounded ${order.type === 'buy' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {order.type === 'buy' ? 'Comprar' : 'Vender'}
                        </span>
                                            </div>
                                            <div className="text-sm">
                                                {order.quantity} @ {formatCurrency(order.limitPrice)}
                                            </div>
                                            <Button
                                                onClick={() => setLimitOrders(prev => prev.filter(o => o.id !== order.id))}
                                                variant="outline"
                                                className="px-2 py-1 text-xs !rounded-md text-white-000 dark:text-slate-100"
                                            >
                                                Cancelar
                                            </Button>
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    )}

                    <AIAssistant prompt={aiPrompt} trigger={tradeCount} />
                </div>

                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <h2 className="text-xl font-bold text-gray-800 dark:text-slate-200 mb-4">Minha Carteira</h2>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center bg-gray-100 dark:bg-slate-700 p-4 rounded-xl">
                                <div className="flex items-center text-gray-700 dark:text-slate-300">
                                    <Wallet className="h-5 w-5 mr-3" />
                                    <span>Saldo em Caixa</span>
                                </div>
                                <span className="font-bold text-lg text-gray-900 dark:text-slate-100">{formatCurrency(cash)}</span>
                            </div>
                            <div className="flex justify-between items-center bg-blue-50 dark:bg-blue-900/40 p-4 rounded-xl">
                                <div className="flex items-center text-blue-700 dark:text-blue-300">
                                    <Briefcase className="h-5 w-5 mr-3" />
                                    <span>Patrimônio em Ações</span>
                                </div>
                                <span className="font-bold text-lg text-blue-900 dark:text-blue-200">{formatCurrency(getPortfolioValue())}</span>
                            </div>

                            <div className="pt-4">
                                <TutorialTooltip concept="diversification">
                                    <h3 className="font-bold text-gray-700 dark:text-slate-300 mb-2 cursor-help">Minhas Ações:</h3>
                                </TutorialTooltip>
                                {portfolio.length > 0 ? (
                                    <div className="space-y-2">
                                        {portfolio.map(ps => {
                                            const stock = stocks.find(s => s.id === ps.stockId);
                                            if (!stock) return null;
                                            const currentValue = stock.price * ps.quantity;
                                            const investedValue = ps.avgPrice * ps.quantity;
                                            const profitLoss = currentValue - investedValue;
                                            const profitLossPercent = (profitLoss / investedValue) * 100;

                                            return (
                                                <div key={ps.stockId} className="bg-gray-50 dark:bg-slate-800 p-3 rounded">
                                                    <div className="flex justify-between items-center text-sm">
                                                        <span className="font-semibold text-white-000 dark:text-slate-100">{stock.ticker}</span>
                                                        <span className={profitLoss >= 0 ? 'text-green-500' : 'text-red-500'}>
                              {profitLossPercent.toFixed(1)}%
                            </span>
                                                    </div>
                                                    <div className="text-xs text-gray-600 dark:text-slate-100">
                                                        {ps.quantity} ações @ {formatCurrency(ps.avgPrice)}
                                                    </div>
                                                    <div className="text-xs text-white-000 dark:text-slate-100">
                                                        Valor atual: {formatCurrency(currentValue)}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500 dark:text-slate-400">Você ainda não possui ações.</p>
                                )}
                            </div>
                        </div>
                    </Card>

                    <PerformanceAnalysis />
                </div>
            </div>
        </div>
    );
};

export default StockMarketSimulator;
