import type { DailyChallenge, DailyEntry, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { dateColumnToString, msUntilNextTashkentMidnight, tashkentDateString } from "@/lib/time";
import { buildDailyGrid, buildDailyPattern, type ShareRound } from "./share";
import type { DailyRoundKind, DailyShareInfo, DailyShareRound, DailyStatus, DailyUserStats } from "./types";
import { getDailyChallengeByDateOrNull } from "./challenge";

function emptyStats(): DailyUserStats {
  return { currentStreak: 0, bestStreak: 0, dailyCompleted: 0, lastPlayedDate: null };
}

export function parseShareRounds(value: Prisma.JsonValue | null | undefined): DailyShareRound[] {
  if (!Array.isArray(value)) return [];
  const rounds: DailyShareRound[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const kind: DailyRoundKind =
      row.kind === "character" || row.kind === "opening" || row.kind === "trivia" ? row.kind : "trivia";
    rounds.push({
      roundNo: typeof row.roundNo === "number" ? row.roundNo : rounds.length + 1,
      kind,
      answered: row.answered !== false,
      isCorrect: row.isCorrect === true,
      score: typeof row.score === "number" ? row.score : 0,
      timeMs: typeof row.timeMs === "number" ? row.timeMs : null,
      hintsUsed: typeof row.hintsUsed === "number" ? row.hintsUsed : 0,
      revealLevel: typeof row.revealLevel === "number" ? row.revealLevel : 0,
      correctAnswer: typeof row.correctAnswer === "string" ? row.correctAnswer : "",
      userAnswer: typeof row.userAnswer === "string" ? row.userAnswer : null,
    });
  }
  return rounds.sort((a, b) => a.roundNo - b.roundNo);
}

export function shareInfoFromEntry(input: {
  date: string;
  entry: Pick<DailyEntry, "score" | "correctCount" | "roundsResult" | "finishedAt">;
  totalRounds: number;
  rank: number | null;
  totalPlayers: number;
  currentStreak: number;
  bestStreak: number;
}): DailyShareInfo {
  const rounds = parseShareRounds(input.entry.roundsResult);
  const shareRounds: ShareRound[] = rounds.map((round) => ({
    isCorrect: round.isCorrect,
    answered: round.answered,
  }));
  return {
    date: input.date,
    score: input.entry.score,
    correctCount: input.entry.correctCount,
    totalRounds: input.totalRounds || rounds.length || 5,
    currentStreak: input.currentStreak,
    bestStreak: input.bestStreak,
    rank: input.rank,
    totalPlayers: input.totalPlayers,
    grid: buildDailyGrid(shareRounds),
    pattern: buildDailyPattern(shareRounds),
    rounds,
  };
}

export function rankEntries(entries: Array<Pick<DailyEntry, "id" | "score" | "finishedAt">>): Map<string, number> {
  const sorted = [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const timeDiff = a.finishedAt.getTime() - b.finishedAt.getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  const ranks = new Map<string, number>();
  sorted.forEach((entry, index) => ranks.set(entry.id, index + 1));
  return ranks;
}

export function shareFromEntry(
  date: string,
  entry: DailyEntry,
  totalRounds: number,
  allEntries: Array<Pick<DailyEntry, "id" | "score" | "finishedAt">>,
  stats: DailyUserStats,
): DailyShareInfo {
  const rank = rankEntries(allEntries).get(entry.id) ?? null;
  return shareInfoFromEntry({
    date,
    entry,
    totalRounds,
    rank,
    totalPlayers: allEntries.length,
    currentStreak: stats.currentStreak,
    bestStreak: stats.bestStreak,
  });
}

/**
 * Kunlik holat: bugungi challenge, foydalanuvchi natijasi, streak va reyting o‘rni.
 * `userId` null bo‘lsa — mehmon uchun umumiy ma’lumot.
 */
export async function getDailyStatus(
  userId: string | null,
  locale: "uz" | "ru" | "en",
  now: Date = new Date(),
): Promise<DailyStatus> {
  const date = tashkentDateString(now);
  const nextResetAt = new Date(now.getTime() + msUntilNextTashkentMidnight(now)).toISOString();
  const challenge: DailyChallenge | null = await getDailyChallengeByDateOrNull(date);

  if (!challenge) {
    return {
      date,
      locale,
      challengeReady: false,
      totalRounds: 5,
      totalPlayers: 0,
      played: false,
      canResume: false,
      activeSessionId: null,
      share: null,
      stats: emptyStats(),
      nextResetAt,
    };
  }

  const [totalPlayers, userStatsRow, entry, activeSession] = await Promise.all([
    prisma.dailyEntry.count({ where: { challengeId: challenge.id } }),
    userId ? prisma.userStats.findUnique({ where: { userId } }) : Promise.resolve(null),
    userId
      ? prisma.dailyEntry.findUnique({ where: { challengeId_userId: { challengeId: challenge.id, userId } } })
      : Promise.resolve(null),
    userId
      ? prisma.gameSession.findFirst({
          where: { userId, mode: "daily", dailyChallengeId: challenge.id, status: "active" },
          select: { id: true },
          orderBy: { startedAt: "desc" },
        })
      : Promise.resolve(null),
  ]);

  const stats: DailyUserStats = userStatsRow
    ? {
        currentStreak: userStatsRow.currentStreak,
        bestStreak: userStatsRow.bestStreak,
        dailyCompleted: userStatsRow.dailyCompleted,
        lastPlayedDate: dateColumnToString(userStatsRow.lastPlayedDate),
      }
    : emptyStats();

  let share: DailyShareInfo | null = null;
  if (entry) {
    const allEntries = await prisma.dailyEntry.findMany({
      where: { challengeId: challenge.id },
      select: { id: true, score: true, finishedAt: true },
    });
    share = shareFromEntry(date, entry, 5, allEntries, stats);
  }

  return {
    date,
    locale,
    challengeReady: true,
    totalRounds: 5,
    totalPlayers,
    played: Boolean(entry),
    canResume: Boolean(activeSession) && !entry,
    activeSessionId: activeSession?.id ?? null,
    share,
    stats,
    nextResetAt,
  };
}
