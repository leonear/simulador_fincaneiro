import React from "react";

export interface SimulationResult {
  year: number;
  totalInvested: number;
  grossAmount: number;
  netAmount: number;
}

export enum InvestmentType {
  CDB = 'CDB',
  LCA = 'LCA',
  TESOURO_SELIC = 'Tesouro SELIC'
}

export interface Stock {
  id: string;
  name: string;
  ticker: string;
  sector: string;
  price: number;
  history: number[];
  dividendYield?: number;
}

export interface PortfolioStock {
  stockId: string;
  quantity: number;
  avgPrice: number;
}

export interface AIAssistantProps {
    prompt: string;
    trigger: any;
}

export interface MarketEvent {
  id: string;
  text: string;
  effect: {
    type: 'stock' | 'sector';
    target: string; // Ticker or Sector name
    impact: number; // e.g., 0.05 for +5%
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  xp: number;
}

export interface UnlockedAchievements {
  [key: string]: boolean;
}

export interface NotificationInfo {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
  icon: React.ComponentType<{ className?: string }>;
}

export interface LevelInfo {
    level: number;
    levelTitle: string;
    progress: number;
    xpInCurrentLevel: number;
    xpForNextLevel: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}