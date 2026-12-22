import type { GameRound, GameSession, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { DailyResultInfo } from "./types";
import { dateColumnToString, tashkentDateString } from "@/lib/time";
import { computeNextStreak } from "@/lib/daily/streak";
import { parseMeta, roundKind } from "./rounds";
import type { DailyShareRound } from "@/lib/daily/types";
import { syncUserToLeaderboard } from "@/lib/leaderboard/service";

function correctAnswerFromMeta(round: GameRound): string {
  const meta = parseMeta(round);
  if (meta.kind === "character") return meta.answer;
  if (meta.kind === "trivia") return meta.correctText;
  return meta.answer;
}

function extractUserAnswerText(round: GameRound): string | null {
  const value = round.userAnswer as { text?: unknown; bonus?: unknown } | null;
  if (!value || typeof value !== "object") return null;
  if (typeof value.text === "string" && value.text.trim()) return value.text.trim();
  return null;
}

function buildShareRounds(rounds: GameRound[]): DailyShareRound[] {
  return rounds
    .slice()
    .sort((a, b) => a.roundNo - b.roundNo)
    .map((round) => ({
      roundNo: round.roundNo,
      kind: roundKind(round),
      answered: round.answeredAt !== null,
      isCorrect: round.isCorrect === true,
      score: round.score,
      timeMs: round.timeMs,
      hintsUsed: round.hintsUsed,
      revealLevel: round.revealLevel,
      correctAnswer: round.answeredAt !== null ? correctAnswerFromMeta(round) : "",
      userAnswer: extractUserAnswerText(round),
    }));
}

/**
 * Kunlik challenge yakunlanganda DailyEntry yaratadi va streakni yangilaydi.
 * `finalizeSessionTx` ichida, `recalculateUserStats` dan oldin chaqiriladi.
 * Takroriy chaqiruvda (entry allaqachon mavjud) streak qayta oshirilmaydi.
 */
export async function recordDailyCompletion(
  tx: Prisma.TransactionClient,
  session: GameSession,
  rounds: GameRound[],
  now: Date,
): Promise<DailyResultInfo | undefined> {
  if (session.mode !== "daily" || !session.userId || !session.dailyChallengeId) return undefined;
  const userId = session.userId;
  const challengeId = session.dailyChallengeId;

  const challenge = await tx.dailyChallenge.findUnique({ where: { id: challengeId } });
  const dateKey = challenge?.date ?? tashkentDateString(now);

  const existingEntry = await tx.dailyEntry.findUnique({
    where: { challengeId_userId: { challengeId, userId } },
  });

  const currentStats = await tx.userStats.findUnique({ where: { userId } });
  const allEntries = async () =>
    tx.dailyEntry.findMany({
      where: { challengeId },
      select: { id: true, score: true, finishedAt: true },
      orderBy: [{ score: "desc" }, { finishedAt: "asc" }, { id: "asc" }],
    });

  if (existingEntry) {
    const entries = await allEntries();
    const rank = entries.findIndex((entry) => entry.id === existingEntry.id);
    return {
      date: dateKey,
      rank: rank >= 0 ? rank + 1 : null,
      totalPlayers: entries.length,
      currentStreak: currentStats?.currentStreak ?? 0,
      bestStreak: currentStats?.bestStreak ?? 0,
      streakIncreased: false,
      streakBroken: false,
    };
  }

  const shareRounds = buildShareRounds(rounds);
  const entry = await tx.dailyEntry.create({
    data: {
      challengeId,
      userId,
      sessionId: session.id,
      score: session.score,
      correctCount: session.correctCount,
      roundsResult: shareRounds as unknown as Prisma.InputJsonValue,
      finishedAt: now,
    },
  });

  let currentStreak = currentStats?.currentStreak ?? 0;
  let bestStreak = currentStats?.bestStreak ?? 0;
  let streakIncreased = false;
  let streakBroken = false;

  if (challenge) {
    const next = computeNextStreak(
      {
        lastPlayedDate: dateColumnToString(currentStats?.lastPlayedDate),
        currentStreak: currentStats?.currentStreak ?? 0,
        bestStreak: currentStats?.bestStreak ?? 0,
      },
      dateKey,
    );
    currentStreak = next.currentStreak;
    bestStreak = next.bestStreak;
    streakIncreased = next.streakIncreased;
    streakBroken = next.streakBroken;
    const playedDate = new Date(`${dateKey}T00:00:00.000Z`);

    await tx.userStats.upsert({
      where: { userId },
      update: {
        currentStreak,
        bestStreak,
        lastPlayedDate: playedDate,
      },
      create: {
        userId,
        currentStreak,
        bestStreak,
        lastPlayedDate: playedDate,
      },
    });
  }

  const entries = await allEntries();
  const rank = entries.findIndex((row) => row.id === entry.id);
  return {
    date: dateKey,
    rank: rank >= 0 ? rank + 1 : null,
    totalPlayers: entries.length,
    currentStreak,
    bestStreak,
    streakIncreased,
    streakBroken,
  };
}

/**
 * Sessiya yakunlangach reytingni yangilash. Har qanday xato yutiladi —
 * o‘yin javobi reyting xizmatiga bog‘lanib qolmasligi kerak.
 */
export async function onSessionFinished(sessionId: string): Promise<void> {
  try {
    const session = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      select: { userId: true, status: true, mode: true, finishedAt: true },
    });
    if (!session || session.status !== "finished" || !session.userId) return;
    const now = session.finishedAt ?? new Date();
    await syncUserToLeaderboard(session.userId, now);
  } catch (error) {
    console.error("[leaderboard] onSessionFinished xatosi:", error);
  }
}
