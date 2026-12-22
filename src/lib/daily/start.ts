import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { GameError } from "@/lib/game/errors";
import {
  buildPublicRound,
  parseMeta,
} from "@/lib/game/rounds";
import { resolvePlannedPick, toPublicSession, type PlannedPick } from "@/lib/game/engine";
import type { StartGameResponse } from "@/lib/game/types";
import { tashkentDateString } from "@/lib/time";
import { ensureDailyChallenge } from "./challenge";
import type { DailyConfig } from "./selection";

/**
 * Kunlik challenge sessiyasini boshlash yoki faol sessiyani davom ettirish.
 * Bir foydalanuvchi bir kunga faqat bitta DailyEntry yaratishi mumkin.
 */
export async function startDailyChallenge(input: {
  userId: string;
  locale: "uz" | "ru" | "en";
  now?: Date;
}): Promise<{ response: StartGameResponse; date: string; resumed: boolean }> {
  const now = input.now ?? new Date();
  const date = tashkentDateString(now);
  const { challenge } = await ensureDailyChallenge(date);
  const config = challenge.config as unknown as DailyConfig;

  try {
    return await prisma.$transaction(async (tx) => {
      // Bir foydalanuvchi uchun start so‘rovlarini ketma-ketlashtiramiz.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`daily:${challenge.id}:${input.userId}`}))`;

      const existingEntry = await tx.dailyEntry.findUnique({
        where: { challengeId_userId: { challengeId: challenge.id, userId: input.userId } },
        select: { id: true },
      });
      if (existingEntry) throw new GameError("dailyAlreadyPlayed", 409);

      const active = await tx.gameSession.findFirst({
        where: {
          userId: input.userId,
          mode: "daily",
          dailyChallengeId: challenge.id,
          status: "active",
        },
        orderBy: { startedAt: "desc" },
      });

      if (active) {
        const latest = await tx.gameRound.findFirst({
          where: { sessionId: active.id },
          orderBy: { roundNo: "desc" },
        });
        if (latest && !latest.answeredAt) {
          return {
            date,
            resumed: true,
            response: {
              session: toPublicSession(active),
              round: buildPublicRound(latest, active.difficulty),
            },
          };
        }
        if (latest && latest.roundNo < active.totalRounds) {
          const picks = config.picksByLocale[active.locale] ?? config.picks;
          const pick = picks[latest.roundNo];
          if (!pick) throw new GameError("dailyNotReady", 409);
          const roundData = await resolvePlannedPick(tx, pick as PlannedPick, active.seed, latest.roundNo + 1, now);
          const nextRound = await tx.gameRound.create({
            data: { sessionId: active.id, ...roundData },
          });
          return {
            date,
            resumed: true,
            response: {
              session: toPublicSession(active),
              round: buildPublicRound(nextRound, active.difficulty),
            },
          };
        }
        // Barcha raundlar javoblangan, ammo sessiya aktiv qolgan bo‘lsa — yakunlaymiz.
        throw new GameError("sessionExpired", 409);
      }

      const picks = config.picksByLocale[input.locale] ?? config.picks;
      const firstPick = picks[0];
      if (!firstPick) throw new GameError("dailyNotReady", 409);
      const seed = `${challenge.seed}:${input.userId}`;
      const firstRound = await resolvePlannedPick(tx, firstPick, seed, 1, now);

      const session = await tx.gameSession.create({
        data: {
          userId: input.userId,
          mode: "daily",
          difficulty: 3,
          totalRounds: 5,
          locale: input.locale,
          seed,
          dailyChallengeId: challenge.id,
          startedAt: now,
          rounds: {
            create: {
              roundNo: firstRound.roundNo,
              kind: firstRound.kind,
              payload: firstRound.payload,
              answerRef: firstRound.answerRef,
              meta: firstRound.meta,
              revealLevel: firstRound.revealLevel,
              hintsUsed: firstRound.hintsUsed,
              servedAt: firstRound.servedAt,
            },
          },
        },
        include: { rounds: true },
      });
      const round = session.rounds[0];
      if (!round) throw new GameError("generic", 500);
      return {
        date,
        resumed: false,
        response: {
          session: toPublicSession(session),
          round: buildPublicRound(round, session.difficulty),
        },
      };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new GameError("dailyAlreadyPlayed", 409);
    }
    throw error;
  }
}

/** Faol sessiya turini aniqlash uchun yordamchi (testlar uchun). */
export function roundKindsFromMeta(metaRaw: Prisma.JsonValue): string {
  return parseMeta({ meta: metaRaw }).kind;
}
