import { LevelInfo } from '../types';

export const LEVEL_THRESHOLDS: readonly number[] = [
    0,      // Nível 1
    100,    // Nível 2
    250,    // Nível 3
    500,    // Nível 4
    800,    // Nível 5
    1200,   // Nível 6
    1700,   // Nível 7
    2300,   // Nível 8
    3000,   // Nível 9
    4000,   // Nível 10
    5000,   // Nível 11
];

export const LEVEL_TITLES: readonly string[] = [
    'Novato',       // Nível 1
    'Iniciante',    // Nível 2
    'Aprendiz',      // Nível 3
    'Explorador',   // Nível 4
    'Investidor',   // Nível 5
    'Estrategista', // Nível 6
    'Especialista', // Nível 7
    'Mestre',       // Nível 8
    'Magnata',      // Nível 9
    'Lenda',        // Nível 10
    'Visionário'    // Nível 11+
];


export const calculateLevelInfo = (xp: number): LevelInfo => {
    let level = 1;
    for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
        if (xp >= LEVEL_THRESHOLDS[i]) {
            level = i + 1;
        } else {
            break;
        }
    }

    const currentLevelIndex = level - 1;
    const nextLevelIndex = level;

    const currentLevelXp = LEVEL_THRESHOLDS[currentLevelIndex] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
    const nextLevelXp = LEVEL_THRESHOLDS[nextLevelIndex] ?? (currentLevelXp + 1000); // For levels beyond the array

    const xpForNextLevel = nextLevelXp - currentLevelXp;
    const xpInCurrentLevel = xp - currentLevelXp;
    const progress = xpForNextLevel > 0 ? (xpInCurrentLevel / xpForNextLevel) * 100 : 100;

    return {
        level,
        levelTitle: LEVEL_TITLES[currentLevelIndex] ?? LEVEL_TITLES[LEVEL_TITLES.length - 1],
        progress: Math.min(100, progress),
        xpInCurrentLevel,
        xpForNextLevel,
    };
};
