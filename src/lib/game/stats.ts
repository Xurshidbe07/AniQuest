/**
 * XP, daraja va yutuqlar hisob-kitobi (spec 6.3).
 * XP = score / 10 (butun qism), Daraja = floor(sqrt(xp / 50)).
 */

export const LEVEL_STEP_XP = 50;

export function xpFromScore(totalScore: number): number {
  return Math.max(0, Math.floor(totalScore / 10));
}

/** floor(sqrt(xp / 50)) — 0, 50, 200, 450, 800 ... XP lar 1, 2, 3, 4... darajalarni beradi. */
export function levelFromXp(xp: number): number {
  if (xp <= 0) return 0;
  return Math.floor(Math.sqrt(xp / LEVEL_STEP_XP));
}

export function xpForLevel(level: number): number {
  return level <= 0 ? 0 : level * level * LEVEL_STEP_XP;
}

export function xpToNextLevel(xp: number): number {
  const level = levelFromXp(xp);
  return Math.max(0, xpForLevel(level + 1) - xp);
}

export function levelProgressPercent(xp: number): number {
  const level = levelFromXp(xp);
  const currentFloor = xpForLevel(level);
  const nextFloor = xpForLevel(level + 1);
  if (nextFloor <= currentFloor) return 100;
  return Math.min(100, Math.max(0, ((xp - currentFloor) / (nextFloor - currentFloor)) * 100));
}

export type AchievementKey =
  | "firstGame"
  | "tenGames"
  | "sharpEye"
  | "triviaMaster"
  | "streak3"
  | "streak7"
  | "level5"
  | "highScore"
  | "openingEar"
  | "dailyFirst";

export type AchievementStats = {
  totalGames: number;
  bestStreak: number;
  level: number;
  highScore: number;
  characterCorrect: number;
  triviaCorrect: number;
  openingCorrect: number;
  dailyCompleted: number;
};

export type AchievementDefinition = {
  key: AchievementKey;
  target: number;
  current: (stats: AchievementStats) => number;
};

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { key: "firstGame", target: 1, current: (s) => s.totalGames },
  { key: "tenGames", target: 10, current: (s) => s.totalGames },
  { key: "sharpEye", target: 10, current: (s) => s.characterCorrect },
  { key: "triviaMaster", target: 25, current: (s) => s.triviaCorrect },
  { key: "streak3", target: 3, current: (s) => s.bestStreak },
  { key: "streak7", target: 7, current: (s) => s.bestStreak },
  { key: "level5", target: 5, current: (s) => s.level },
  { key: "highScore", target: 1000, current: (s) => s.highScore },
  { key: "openingEar", target: 5, current: (s) => s.openingCorrect },
  { key: "dailyFirst", target: 1, current: (s) => s.dailyCompleted },
];

export type AchievementProgress = {
  key: AchievementKey;
  unlocked: boolean;
  current: number;
  target: number;
  progressPercent: number;
};

export function evaluateAchievements(stats: AchievementStats): AchievementProgress[] {
  return ACHIEVEMENTS.map((definition) => {
    const current = Math.max(0, definition.current(stats));
    return {
      key: definition.key,
      unlocked: current >= definition.target,
      current: Math.min(current, definition.target),
      target: definition.target,
      progressPercent: Math.min(100, Math.round((current / definition.target) * 100)),
    };
  });
}
