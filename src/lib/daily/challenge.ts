import type { DailyChallenge, DailyEntry, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { GameError } from "@/lib/game/errors";
import {
  buildDailyConfig,
  dailySeedForDate,
  DAILY_LOCALES,
  type DailyConfig,
  type DailyPools,
} from "./selection";
import { isValidDateString } from "@/lib/time";

/** Kunlik challenge yozuvini (agar hali bo‘lmasa) deterministik tanlovlar bilan yaratadi. */
export async function ensureDailyChallenge(
  date: string,
): Promise<{ challenge: DailyChallenge; created: boolean; config: DailyConfig }> {
  if (!isValidDateString(date)) throw new GameError("invalidInput", 400);

  const existing = await prisma.dailyChallenge.findUnique({ where: { date } });
  if (existing) {
    return { challenge: existing, created: false, config: existing.config as unknown as DailyConfig };
  }

  const [characters, openings, trivia] = await Promise.all([
    prisma.character.findMany({
      where: { difficulty: 3 },
      select: { id: true, animeId: true },
      orderBy: { id: "asc" },
    }),
    prisma.opening.findMany({
      where: { status: "ready" },
      select: { id: true },
      orderBy: { id: "asc" },
    }),
    Promise.all(
      DAILY_LOCALES.map(async (locale) => {
        const questions = await prisma.question.findMany({
          where: { status: "approved", locale },
          select: {
            id: true,
            dedupeKey: true,
            options: { select: { isCorrect: true, text: true } },
          },
          orderBy: { id: "asc" },
        });
        const valid = questions.filter((question) => {
          const correct = question.options.filter((option) => option.isCorrect).length;
          const uniqueTexts = new Set(question.options.map((option) => option.text.trim().toLowerCase()));
          return question.options.length === 4 && correct === 1 && uniqueTexts.size === 4;
        });
        return [locale, valid.map(({ id, dedupeKey }) => ({ id, dedupeKey }))] as const;
      }),
    ),
  ]);

  const triviaPools = Object.fromEntries(trivia) as DailyPools["trivia"];
  const fallbackCharacters =
    characters.length >= 2
      ? characters
      : await prisma.character.findMany({ select: { id: true, animeId: true }, orderBy: { id: "asc" } });
  const seed = dailySeedForDate(date);
  const config = buildDailyConfig(seed, {
    characters: fallbackCharacters,
    openings,
    trivia: triviaPools,
  });
  if (!config) throw new GameError("dailyNotReady", 409, "Kunlik challenge uchun kontent yetarli emas");

  try {
    const challenge = await prisma.dailyChallenge.create({
      data: { date, seed, config: config as unknown as Prisma.InputJsonValue },
    });
    return { challenge, created: true, config };
  } catch (error) {
    // Parallel cron/start chaqiruvlari: date unikal — mavjudini qaytaramiz.
    const raced = await prisma.dailyChallenge.findUnique({ where: { date } });
    if (raced) {
      return { challenge: raced, created: false, config: raced.config as unknown as DailyConfig };
    }
    throw error;
  }
}

/** Bugungi challenge mavjud bo‘lmasa null qaytaradi (GET uchun yumshoq). */
export async function findDailyChallenge(date: string): Promise<DailyChallenge | null> {
  return prisma.dailyChallenge.findUnique({ where: { date } });
}

export async function getDailyChallengeByDateOrNull(date: string): Promise<DailyChallenge | null> {
  const existing = await findDailyChallenge(date);
  if (existing) return existing;
  try {
    return (await ensureDailyChallenge(date)).challenge;
  } catch (error) {
    if (error instanceof GameError && error.code === "dailyNotReady") return null;
    throw error;
  }
}

export function findDailyEntry(challengeId: string, userId: string): Promise<DailyEntry | null> {
  return prisma.dailyEntry.findUnique({
    where: { challengeId_userId: { challengeId, userId } },
  });
}
