import { PortfolioStock, UnlockedAchievements } from '../types';

const STOCK_STATE_KEY = 'investasim-stock-state';
const ACHIEVEMENTS_KEY = 'investasim-achievements';
const XP_KEY = 'investasim-xp';

export interface StockState {
  portfolio: PortfolioStock[];
  cash: number;
}

export const saveStockState = (state: StockState) => {
  try {
    const serializedState = JSON.stringify(state);
    localStorage.setItem(STOCK_STATE_KEY, serializedState);
  } catch (error) {
    console.error("Could not save stock state:", error);
  }
};

export const loadStockState = (): StockState | undefined => {
  try {
    const serializedState = localStorage.getItem(STOCK_STATE_KEY);
    if (serializedState === null) {
      return undefined;
    }
    return JSON.parse(serializedState);
  } catch (error) {
    console.error("Could not load stock state:", error);
    return undefined;
  }
};

export const loadAchievements = (): UnlockedAchievements => {
  try {
    const serializedAchievements = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (serializedAchievements === null) {
      return {};
    }
    return JSON.parse(serializedAchievements);
  } catch (error) {
    console.error("Could not load achievements:", error);
    return {};
  }
};

export const saveAchievements = (achievements: UnlockedAchievements) => {
  try {
    const serializedAchievements = JSON.stringify(achievements);
    localStorage.setItem(ACHIEVEMENTS_KEY, serializedAchievements);
  } catch (error) {
    console.error("Could not save achievements:", error);
  }
};

export const saveXp = (xp: number) => {
  try {
    localStorage.setItem(XP_KEY, xp.toString());
  } catch (error) {
    console.error("Could not save XP:", error);
  }
};

export const loadXp = (): number => {
  try {
    const xp = localStorage.getItem(XP_KEY);
    if (xp === null) {
      return 0;
    }
    return parseInt(xp, 10);
  } catch (error) {
    console.error("Could not load XP:", error);
    return 0;
  }
};