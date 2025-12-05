import { Achievement, UnlockedAchievements, PortfolioStock, Stock } from '../types';
import { PiggyBank, Briefcase, TrendingUp, Shield, Award, Gem } from 'lucide-react';

export const achievementsList: Achievement[] = [
  { id: 'first_investment', title: 'Primeiro Passo', description: 'Compre sua primeira ação e inicie sua jornada.', icon: PiggyBank, xp: 25 },
  { id: 'portfolio_builder', title: 'Pequeno Investidor', description: 'Construa uma carteira com 3 ações diferentes.', icon: Briefcase, xp: 50 },
  { id: 'diversifier', title: 'Mente Diversificada', description: 'Tenha ações de 3 setores diferentes.', icon: Shield, xp: 75 },
  { id: 'bull_market', title: 'Surfando na Alta', description: 'Obtenha um lucro de R$ 500 em sua carteira.', icon: TrendingUp, xp: 75 },
  { id: 'tycoon', title: 'Pequeno Magnata', description: 'Atinja um patrimônio total de R$ 15.000.', icon: Award, xp: 100 },
  { id: 'dividend_earner', title: 'Renda Passiva', description: 'Receba dividendos pela primeira vez.', icon: Gem, xp: 50 },
];

interface GameState {
    portfolio: PortfolioStock[];
    cash: number;
    stocks: Stock[]; // Need full stock data for checks
}

export const checkAndUnlockAchievement = (state: GameState, unlocked: UnlockedAchievements): string | null => {
    
    // --- FIRST INVESTMENT ---
    if (!unlocked.first_investment && state.portfolio.length > 0) {
        return 'first_investment';
    }

    // --- PORTFOLIO BUILDER ---
    if (!unlocked.portfolio_builder && state.portfolio.length >= 3) {
        return 'portfolio_builder';
    }
    
    // --- DIVERSIFIER ---
    if (!unlocked.diversifier && state.portfolio.length > 0) {
        const sectors = new Set(state.portfolio.map(p => {
            const stock = state.stocks.find(s => s.id === p.stockId);
            return stock ? stock.sector : '';
        }).filter(Boolean)); // Filter out empty sectors
        if (sectors.size >= 3) {
            return 'diversifier';
        }
    }

    const totalPortfolioValue = state.portfolio.reduce((acc, p) => {
        const stock = state.stocks.find(s => s.id === p.stockId);
        return acc + (stock ? stock.price * p.quantity : 0);
    }, 0);

    const totalCost = state.portfolio.reduce((acc, p) => acc + p.avgPrice * p.quantity, 0);
    const profit = totalPortfolioValue - totalCost;
    
    // --- BULL MARKET ---
    if (!unlocked.bull_market && profit >= 500) {
        return 'bull_market';
    }

    const totalPatrimony = state.cash + totalPortfolioValue;

    // --- TYCOON ---
    if (!unlocked.tycoon && totalPatrimony >= 15000) {
        return 'tycoon';
    }

    // --- DIVIDEND EARNER ---
    // This is better handled in the component where the dividend event occurs.
    // We can add a check here if we pass a `dividendJustPaid` flag into the state.
    // For now, it's triggered from the component.
    
    return null;
};