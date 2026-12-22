import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  evaluateAchievements,
  levelFromXp,
  levelProgressPercent,
  xpToNextLevel,
  type AchievementStats,
} from "./stats";

type DbClient = PrismaClient | Prisma.TransactionClient;

/** Foydalanuvchi statistikasini yakunlangan sessiyalar va kunlik natijalardan qayta hisoblaydi. */
export async function recalculateUserStats(db: DbClient, userId: string) {
  const [sessions, roundCounts, dailyCompleted, existing] = await Promise.all([
    db.gameSession.findMany({
      where: { userId, status: "finished" },
      select: { score: true, correctCount: true, xpEarned: true },
    }),
    db.gameRound.groupBy({
      by: ["kind"],
      where: { isCorrect: true, session: { userId, status: "finished" } },
      _count: { _all: true },
    }),
    db.dailyEntry.count({ where: { userId } }),
    db.userStats.findUnique({ where: { userId } }),
  ]);

  const xp = sessions.reduce((sum, session) => sum + session.xpEarned, 0);
  const correctAnswers = sessions.reduce((sum, session) => sum + session.correctCount, 0);
  const highScore = sessions.reduce((max, session) => Math.max(max, session.score), 0);
  const countByKind = new Map(roundCounts.map((row) => [row.kind, row._count._all]));

  const data = {
    xp,
    level: levelFromXp(xp),
    totalGames: sessions.length,
    correctAnswers,
    characterCorrect: countByKind.get("character") ?? 0,
    triviaCorrect: countByKind.get("trivia") ?? 0,
    openingCorrect: countByKind.get("opening") ?? 0,
    dailyCompleted,
    highScore,
  };

  return db.userStats.upsert({
    where: { userId },
    update: data,
    create: {
      userId,
      ...data,
      currentStreak: existing?.currentStreak ?? 0,
      bestStreak: existing?.bestStreak ?? 0,
      lastPlayedDate: existing?.lastPlayedDate ?? null,
    },
  });
}

export async function getProfileData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { stats: true },
  });
  if (!user) return null;

  const statsRow =
    user.stats ??
    (await prisma.userStats.upsert({
      where: { userId },
      update: {},
      create: { userId },
    }));

  const [recentGames, totalRounds] = await Promise.all([
    prisma.gameSession.findMany({
      where: { userId, status: "finished" },
      orderBy: { finishedAt: "desc" },
      take: 10,
      select: {
        id: true,
        mode: true,
        difficulty: true,
        score: true,
        correctCount: true,
        totalRounds: true,
        xpEarned: true,
        finishedAt: true,
      },
    }),
    prisma.gameRound.count({
      where: { session: { userId, status: "finished" } },
    }),
  ]);

  const achievementStats: AchievementStats = {
    totalGames: statsRow.totalGames,
    bestStreak: statsRow.bestStreak,
    level: statsRow.level,
    highScore: statsRow.highScore,
    characterCorrect: statsRow.characterCorrect,
    triviaCorrect: statsRow.triviaCorrect,
    openingCorrect: statsRow.openingCorrect,
    dailyCompleted: statsRow.dailyCompleted,
  };

  return {
    user: {
      id: user.id,
      name: user.name ?? user.email?.split("@")[0] ?? "User",
      email: user.email,
      image: user.image,
      locale: user.locale,
      role: user.role,
      isAdmin: user.role === "ADMIN",
      createdAt: user.createdAt,
    },
    stats: {
      xp: statsRow.xp,
      level: statsRow.level,
      totalGames: statsRow.totalGames,
      correctAnswers: statsRow.correctAnswers,
      bestStreak: statsRow.bestStreak,
      currentStreak: statsRow.currentStreak,
      lastPlayedDate: statsRow.lastPlayedDate,
      characterCorrect: statsRow.characterCorrect,
      triviaCorrect: statsRow.triviaCorrect,
      openingCorrect: statsRow.openingCorrect,
      dailyCompleted: statsRow.dailyCompleted,
      highScore: statsRow.highScore,
      totalRounds,
      accuracy: totalRounds > 0 ? Math.round((statsRow.correctAnswers / totalRounds) * 100) : 0,
      xpToNext: xpToNextLevel(statsRow.xp),
      levelProgress: levelProgressPercent(statsRow.xp),
    },
    achievements: evaluateAchievements(achievementStats),
    recentGames,
  };
}
