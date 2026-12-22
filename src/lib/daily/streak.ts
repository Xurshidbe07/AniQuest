import { addDaysToDateString } from "@/lib/time";

/**
 * Kunlik challenge streak hisobi (sof funksiyalar — testlanadi).
 * Qoidalar:
 *  - birinchi marta o‘ynasa: 1;
 *  - kechagi kunga ketma-ket o‘ynasa: +1;
 *  - o‘sha kuni takroran chaqirilsa: o‘zgarmaydi;
 *  - kun o‘tkazib yuborilgan bo‘lsa: 1 dan qayta boshlanadi.
 */

export type StreakState = {
  lastPlayedDate: string | null;
  currentStreak: number;
  bestStreak: number;
};

export type NextStreakResult = {
  currentStreak: number;
  bestStreak: number;
  streakIncreased: boolean;
  streakBroken: boolean;
  streakReset: boolean;
};

export function computeNextStreak(state: StreakState, playDate: string): NextStreakResult {
  const previous = state.lastPlayedDate;
  const current = Math.max(0, Math.floor(state.currentStreak || 0));
  const best = Math.max(0, Math.floor(state.bestStreak || 0));

  if (previous === playDate) {
    const normalized = Math.max(1, current);
    return {
      currentStreak: normalized,
      bestStreak: Math.max(best, normalized),
      streakIncreased: false,
      streakBroken: false,
      streakReset: false,
    };
  }

  const continued = previous !== null && previous === addDaysToDateString(playDate, -1);
  const nextCurrent = continued ? current + 1 : 1;
  const broken = previous !== null && !continued;
  return {
    currentStreak: nextCurrent,
    bestStreak: Math.max(best, nextCurrent),
    streakIncreased: nextCurrent > current,
    streakBroken: broken,
    streakReset: nextCurrent === 1,
  };
}

/**
 * Ko‘rsatish uchun amaldagi streak: agar oxirgi kunlik o‘yin kechadan
 * oldin bo‘lsa yoki umuman bo‘lmasa — 0.
 */
export function effectiveStreak(
  lastPlayedDate: string | null | undefined,
  currentStreak: number,
  today: string,
): number {
  if (!lastPlayedDate) return 0;
  const yesterday = addDaysToDateString(today, -1);
  if (lastPlayedDate === today || lastPlayedDate === yesterday) {
    return Math.max(0, Math.floor(currentStreak || 0));
  }
  return 0;
}
