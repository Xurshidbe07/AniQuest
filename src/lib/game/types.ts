/** O‘yin yadrosining umumiy tiplari (klient va server uchun). */

export const ROUND_KINDS = ["character", "trivia", "opening"] as const;
export type RoundKind = (typeof ROUND_KINDS)[number];

export const PLAYABLE_MODES = ["character", "trivia", "opening"] as const;
export type PlayableMode = (typeof PLAYABLE_MODES)[number];

export const GAME_MODES = ["character", "trivia", "opening", "daily"] as const;
export type AnyGameMode = (typeof GAME_MODES)[number];

export const OPENING_STAGES = [3, 6, 10, 15] as const;
export const CHARACTER_MAX_HINTS = 3;
export const CHARACTER_MAX_ATTEMPTS = 3;
export const CHARACTER_REVEAL_LEVELS = 3;
export const CHARACTER_CLEAR_LEVEL = 4;

export const ROUND_TIME_LIMIT_SEC: Record<RoundKind, number> = {
  character: 30,
  trivia: 20,
  opening: 45,
};

export const ALLOWED_ROUNDS = [10, 15, 20] as const;
export const MAX_ROUNDS = ALLOWED_ROUNDS[ALLOWED_ROUNDS.length - 1]!;

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type PublicCharacterRound = {
  roundNo: number;
  kind: "character";
  difficulty: number;
  timeLimitSec: number;
  maxHints: number;
  imageUrl: string;
  revealLevel: number;
  servedAt: string;
  deadlineAt: string;
};

export type PublicTriviaRound = {
  roundNo: number;
  kind: "trivia";
  difficulty: number;
  timeLimitSec: number;
  maxHints: 0;
  question: string;
  category: string;
  options: Array<{ id: string; text: string }>;
  servedAt: string;
  deadlineAt: string;
};

export type PublicOpeningRound = {
  roundNo: number;
  kind: "opening";
  difficulty: number;
  timeLimitSec: number;
  maxHints: number;
  stageNo: number;
  maxStageNo: number;
  stageSec: number;
  audioUrl: string;
  servedAt: string;
  deadlineAt: string;
};

export type PublicRound = PublicCharacterRound | PublicTriviaRound | PublicOpeningRound;

export type CharacterHint =
  | { index: number; type: "genre" | "year"; value: string | number }
  | { index: number; type: "firstLetter"; firstLetter: string; nameLength: number };

export type RoundResult = {
  roundNo: number;
  kind: RoundKind;
  correct: boolean;
  finishedRound: boolean;
  timedOut: boolean;
  suspicious: boolean;
  score: number;
  timeMs: number;
  correctAnswer: string | null;
  correctOptionId?: string;
  explanation?: string;
  imageUrl?: string;
  animeTitle?: string;
  songTitle?: string | null;
  artist?: string | null;
  bonusCorrect?: boolean | null;
  revealLevel?: number;
  hintsUsed?: number;
  attemptsLeft?: number;
  messageKey?: "suspicious" | "wrongRetry" | "timeUp";
};

export type PublicSessionState = {
  id: string;
  mode: AnyGameMode;
  difficulty: number;
  totalRounds: number;
  status: "active" | "finished" | "abandoned";
  score: number;
  correctCount: number;
  xpEarned: number;
  locale: "uz" | "ru" | "en";
  /** Anime bo‘yicha tanlangan trivia sessiyasida anime ID (aks holda null). */
  animeId?: string | null;
  /** Sessiya davomida ko‘rsatish uchun anime nomi. */
  animeTitle?: string | null;
};

export type RoundBreakdown = {
  roundNo: number;
  kind: RoundKind;
  answered: boolean;
  isCorrect: boolean;
  score: number;
  timeMs: number | null;
  hintsUsed: number;
  revealLevel: number;
  correctAnswer: string;
  userAnswer: string | null;
};

export type DailyResultInfo = {
  date: string;
  rank: number | null;
  totalPlayers: number;
  currentStreak: number;
  bestStreak: number;
  streakIncreased: boolean;
  streakBroken: boolean;
};

export type GameSummary = {
  sessionId: string;
  mode: AnyGameMode;
  difficulty: number;
  totalRounds: number;
  answeredRounds: number;
  score: number;
  correctCount: number;
  accuracy: number;
  xpEarned: number;
  level: number;
  leveledUp: boolean;
  newLevel: number | null;
  status: "finished";
  rounds: RoundBreakdown[];
  daily?: DailyResultInfo;
};

export type AnswerResponse = {
  result: RoundResult;
  session: PublicSessionState;
  nextRound: PublicRound | null;
  summary?: GameSummary;
};

export type StartGameResponse = {
  session: PublicSessionState;
  round: PublicRound;
};

export type HintResponse = {
  roundNo: number;
  kind: "character" | "opening";
  hintsUsed: number;
  maxHints: number;
  revealLevel: number;
  imageUrl?: string;
  audioUrl?: string;
  stageSec?: number;
  hint?: CharacterHint;
};
