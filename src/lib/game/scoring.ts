import type { Difficulty, RoundKind } from "./types";

/**
 * Ball hisoblash (spec 6.3):
 *   base = 100 * difficulty multiplier (1: 1.0, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2.0)
 *   hint_penalty = 20% har bir yordam uchun (maks. 60%)
 *   time_bonus = 0..30% (javob tezligiga qarab)
 *   opening stage factor: 3s = 1.0, 6s = 0.8, 10s = 0.65, 15s = 0.5
 *   score = round(base * (1 - hint_penalty) * (1 + time_bonus) * stage_factor)
 */

export const DIFFICULTY_MULTIPLIERS: Record<Difficulty, number> = {
  1: 1,
  2: 1.25,
  3: 1.5,
  4: 1.75,
  5: 2,
};

export const HINT_PENALTY_PER_HINT = 0.2;
export const MAX_HINT_PENALTY = 0.6;
export const MAX_TIME_BONUS = 0.3;
export const OPENING_STAGE_FACTORS = [1, 0.8, 0.65, 0.5] as const;

export function difficultyMultiplier(difficulty: number): number {
  const clamped = Math.min(5, Math.max(1, Math.round(difficulty)));
  return DIFFICULTY_MULTIPLIERS[clamped as Difficulty] ?? 1;
}

export function baseScore(difficulty: number): number {
  return Math.round(100 * difficultyMultiplier(difficulty));
}

export function hintPenalty(hintsUsed: number): number {
  const count = Math.min(3, Math.max(0, Math.floor(hintsUsed)));
  return Math.min(MAX_HINT_PENALTY, count * HINT_PENALTY_PER_HINT);
}

/** Tezlik bonusi: darhol javob = 30%, vaqt tugaganda = 0%. */
export function timeBonus(elapsedMs: number, timeLimitMs: number): number {
  if (timeLimitMs <= 0) return 0;
  const remainingRatio = 1 - Math.min(1, Math.max(0, elapsedMs) / timeLimitMs);
  return MAX_TIME_BONUS * remainingRatio;
}

export function openingStageFactor(stageNo: number): number {
  const clamped = Math.min(OPENING_STAGE_FACTORS.length - 1, Math.max(0, Math.floor(stageNo)));
  return OPENING_STAGE_FACTORS[clamped] ?? 1;
}

export type ScoreInput = {
  difficulty: number;
  timeLimitMs: number;
  elapsedMs: number;
  kind: RoundKind;
  hintsUsed: number;
  /** Opening uchun ochilgan bosqich (0..3). */
  stageNo?: number;
};

export type ScoreBreakdown = {
  base: number;
  hintPenalty: number;
  timeBonus: number;
  stageFactor: number;
  score: number;
};

export function scoreCorrectAnswer(input: ScoreInput): ScoreBreakdown {
  const base = baseScore(input.difficulty);
  const penalty = input.kind === "opening" ? 0 : hintPenalty(input.hintsUsed);
  const bonus =
    input.elapsedMs >= input.timeLimitMs ? 0 : timeBonus(input.elapsedMs, input.timeLimitMs);
  const stageFactor = input.kind === "opening" ? openingStageFactor(input.stageNo ?? 0) : 1;

  const raw = base * (1 - penalty) * (1 + bonus) * stageFactor;
  return {
    base,
    hintPenalty: penalty,
    timeBonus: Number(bonus.toFixed(4)),
    stageFactor,
    score: Math.max(0, Math.round(raw + 1e-9)),
  };
}

/** Juda tez (inson uchun deyarli imkonsiz) javoblar — cheating signali. */
export const SUSPICIOUS_ANSWER_MS: Record<RoundKind, number> = {
  character: 300,
  trivia: 300,
  opening: 450,
};

export function isSuspiciouslyFast(kind: RoundKind, elapsedMs: number): boolean {
  return elapsedMs >= 0 && elapsedMs < SUSPICIOUS_ANSWER_MS[kind];
}
