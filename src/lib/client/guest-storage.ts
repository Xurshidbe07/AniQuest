"use client";

import { evaluateAchievements, levelFromXp, type AchievementProgress } from "@/lib/game/stats";

const KEYS = {
  sessions: "animequiz:guestSessions",
  results: "animequiz:guestResults",
} as const;

export type GuestRoundResult = {
  kind: "character" | "opening" | "trivia" | "daily";
  isCorrect: boolean;
};

export type GuestResult = {
  sessionId: string;
  mode: "character" | "trivia" | "opening" | "daily";
  difficulty: number;
  score: number;
  correctCount: number;
  totalRounds: number;
  xpEarned: number;
  finishedAt: string;
  rounds: GuestRoundResult[];
};

function readArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeArray<T>(key: string, value: T[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage to‘lgan yoki o‘chirilgan bo‘lsa jim o‘tamiz.
  }
}

export function getGuestResults(): GuestResult[] {
  return readArray<GuestResult>(KEYS.results);
}

export function addGuestResult(result: GuestResult) {
  const results = getGuestResults().filter((item) => item.sessionId !== result.sessionId);
  results.unshift(result);
  writeArray(KEYS.results, results.slice(0, 50));

  const sessions = getGuestSessionIds().filter((id) => id !== result.sessionId);
  sessions.push(result.sessionId);
  writeArray(KEYS.sessions, sessions.slice(-50));
}

export function getGuestSessionIds(): string[] {
  return readArray<string>(KEYS.sessions).filter((value) => typeof value === "string" && value.length > 0);
}

export function clearGuestSessions(ids: string[]) {
  if (ids.length === 0) return;
  const remove = new Set(ids);
  writeArray(
    KEYS.sessions,
    getGuestSessionIds().filter((id) => !remove.has(id)),
  );
}

export function clearAllGuestData() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEYS.sessions);
  window.localStorage.removeItem(KEYS.results);
}

export type GuestStats = {
  totalGames: number;
  xp: number;
  level: number;
  correctAnswers: number;
  totalRounds: number;
  highScore: number;
  bestScore: number;
  characterCorrect: number;
  triviaCorrect: number;
  openingCorrect: number;
  dailyCompleted: number;
  accuracy: number;
  bestStreak: number;
  currentStreak: number;
  highScoreValue: number;
};

export function getGuestStats(): GuestStats {
  const results = getGuestResults();
  const xp = results.reduce((sum, item) => sum + item.xpEarned, 0);
  const correctAnswers = results.reduce((sum, item) => sum + item.correctCount, 0);
  const totalRounds = results.reduce((sum, item) => sum + item.totalRounds, 0);
  const bestScore = results.reduce((max, item) => Math.max(max, item.score), 0);

  let characterCorrect = 0;
  let triviaCorrect = 0;
  let openingCorrect = 0;

  // Faqat kind bo‘yicha aniq ma’lumot bor raundlarni hisoblaymiz.
  for (const result of results) {
    for (const round of result.rounds) {
      if (!round.isCorrect) continue;
      if (round.kind === "character") characterCorrect++;
      else if (round.kind === "trivia") triviaCorrect++;
      else if (round.kind === "opening") openingCorrect++;
    }
  }

  return {
    totalGames: results.length,
    xp,
    level: levelFromXp(xp),
    correctAnswers,
    totalRounds,
    highScore: bestScore,
    bestScore,
    characterCorrect,
    triviaCorrect,
    openingCorrect,
    dailyCompleted: 0,
    accuracy: totalRounds > 0 ? Math.round((correctAnswers / totalRounds) * 100) : 0,
    bestStreak: 0,
    currentStreak: 0,
    highScoreValue: bestScore,
  };
}

export function getGuestAchievements(): AchievementProgress[] {
  const stats = getGuestStats();
  return evaluateAchievements({
    totalGames: stats.totalGames,
    bestStreak: stats.bestStreak,
    level: stats.level,
    highScore: stats.bestScore,
    characterCorrect: stats.characterCorrect,
    triviaCorrect: stats.triviaCorrect,
    openingCorrect: stats.openingCorrect,
    dailyCompleted: stats.dailyCompleted,
  });
}
