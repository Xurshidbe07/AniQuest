/** Kunlik challenge uchun klient va server umumiy tiplari. */

export type DailyRoundKind = "character" | "trivia" | "opening";

export type DailyShareRound = {
  roundNo: number;
  kind: DailyRoundKind;
  answered: boolean;
  isCorrect: boolean;
  score: number;
  timeMs: number | null;
  hintsUsed: number;
  revealLevel: number;
  correctAnswer: string;
  userAnswer: string | null;
};

export type DailyShareInfo = {
  date: string;
  score: number;
  correctCount: number;
  totalRounds: number;
  currentStreak: number;
  bestStreak: number;
  rank: number | null;
  totalPlayers: number;
  grid: string;
  pattern: string;
  rounds: DailyShareRound[];
};

export type DailyUserStats = {
  currentStreak: number;
  bestStreak: number;
  dailyCompleted: number;
  lastPlayedDate: string | null;
};

export type DailyStatus = {
  date: string;
  locale: "uz" | "ru" | "en";
  challengeReady: boolean;
  totalRounds: number;
  totalPlayers: number;
  played: boolean;
  canResume: boolean;
  activeSessionId: string | null;
  share: DailyShareInfo | null;
  stats: DailyUserStats;
  nextResetAt: string;
};

export type DailyCronResponse = {
  ok: true;
  date: string;
  created: boolean;
  picks: Array<{ kind: DailyRoundKind }>;
};
