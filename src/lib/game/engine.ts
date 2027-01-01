import { randomBytes } from "node:crypto";
import type { GameRound, GameSession, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { xpFromScore, levelFromXp } from "./stats";
import { recalculateUserStats } from "./profile";
import { GameError } from "./errors";
import {
  ALLOWED_ROUNDS,
  CHARACTER_CLEAR_LEVEL,
  CHARACTER_MAX_HINTS,
  OPENING_STAGES,
  ROUND_TIME_LIMIT_SEC,
  type AnswerResponse,
  type AnyGameMode,
  type CharacterHint,
  type DailyResultInfo,
  type GameSummary,
  type HintResponse,
  type PlayableMode,
  type PublicRound,
  type PublicSessionState,
  type RoundBreakdown,
  type RoundKind,
  type RoundResult,
  type StartGameResponse,
} from "./types";
import {
  buildPublicRound,
  clampOpeningStage,
  clampRevealLevel,
  hintForCharacter,
  parseMeta,
  parsePayload,
  roundKind,
  type CharacterRoundMeta,
  type RoundMeta,
  type TriviaRoundPayload,
} from "./rounds";
import {
  buildCharacterRound,
  buildOpeningRound,
  buildTriviaRound,
  prepareRegularRound,
  type DbClient,
  type RoundCreateData,
} from "./selection";
import {
  isSuspiciouslyFast,
  scoreCorrectAnswer,
} from "./scoring";
import { templateKeyOf } from "./trivia-pool";
import { normalizeAnswer, sortedTokens, verifyAnswer, verifyBonusSong } from "./verify";
import { openingAudioUrl, characterImageUrl } from "./urls";
import { recordDailyCompletion, onSessionFinished } from "./after-finish";
import {
  encodeProgressiveSeed,
  isProgressiveSeed,
  progressiveDifficultyForRound,
} from "./seed";

export type EngineUser = { id: string } | null;

export type PlannedPick = { kind: RoundKind; refId: string };

type DailyConfig = {
  picks?: PlannedPick[];
  picksByLocale?: Partial<Record<"uz" | "ru" | "en", PlannedPick[]>>;
};

type Locale = "uz" | "ru" | "en";

/* ────────────────────────── Session helpers ────────────────────────── */

export function toPublicSession(
  session: GameSession,
  animeTitle: string | null = null,
): PublicSessionState {
  return {
    id: session.id,
    mode: session.mode,
    difficulty: session.difficulty,
    totalRounds: session.totalRounds,
    status: session.status,
    score: session.score,
    correctCount: session.correctCount,
    xpEarned: session.xpEarned,
    locale: session.locale,
    animeId: session.animeId ?? null,
    animeTitle,
  };
}

function assertSessionAccess(session: GameSession, user: EngineUser) {
  if (session.userId) {
    if (!user) throw new GameError("unauthorized", 401);
    if (session.userId !== user.id) throw new GameError("forbidden", 403);
  }
}

async function lockSession(tx: Prisma.TransactionClient, sessionId: string) {
  await tx.$queryRaw`SELECT id FROM "game_sessions" WHERE id = ${sessionId} FOR UPDATE`;
}

async function resolveCurrentRound(
  tx: Prisma.TransactionClient,
  sessionId: string,
  roundNo: number,
): Promise<GameRound> {
  const latest = await tx.gameRound.findFirst({
    where: { sessionId },
    orderBy: { roundNo: "desc" },
  });
  if (!latest) throw new GameError("sessionExpired", 409);
  if (roundNo > latest.roundNo) throw new GameError("roundMismatch", 409);
  if (roundNo < latest.roundNo) {
    const old = await tx.gameRound.findUnique({
      where: { sessionId_roundNo: { sessionId, roundNo } },
    });
    if (old?.answeredAt) throw new GameError("roundAlreadyAnswered", 409);
    throw new GameError("sessionExpired", 409);
  }
  if (latest.answeredAt) throw new GameError("roundAlreadyAnswered", 409);
  return latest;
}

/* ────────────────────────── Round preparation ────────────────────────── */

export async function resolvePlannedPick(
  db: DbClient,
  pick: PlannedPick,
  seed: string,
  roundNo: number,
  servedAt: Date,
): Promise<RoundCreateData> {
  if (pick.kind === "character") {
    const character = await db.character.findUnique({
      where: { id: pick.refId },
      include: { anime: true },
    });
    if (!character) throw new GameError("noCharacters", 409);
    return buildCharacterRound(character, roundNo, servedAt);
  }
  if (pick.kind === "trivia") {
    const question = await db.question.findUnique({
      where: { id: pick.refId },
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });
    if (!question || question.status !== "approved") throw new GameError("noQuestions", 409);
    return buildTriviaRound(question, seed, roundNo, servedAt);
  }
  const opening = await db.opening.findUnique({
    where: { id: pick.refId },
    include: { anime: true },
  });
  if (!opening || opening.status !== "ready") throw new GameError("noOpenings", 409);
  return buildOpeningRound(opening, roundNo, servedAt);
}

export async function getDailyPickForSession(
  db: DbClient,
  session: Pick<GameSession, "dailyChallengeId" | "locale">,
  roundNo: number,
): Promise<PlannedPick> {
  if (!session.dailyChallengeId) throw new GameError("dailyNotReady", 409);
  const challenge = await db.dailyChallenge.findUnique({
    where: { id: session.dailyChallengeId },
  });
  const config = (challenge?.config ?? null) as DailyConfig | null;
  const picks = config?.picksByLocale?.[session.locale] ?? config?.picks ?? [];
  const pick = picks[roundNo - 1];
  if (!pick) throw new GameError("dailyNotReady", 409);
  return pick;
}

export async function prepareRoundForSession(
  db: DbClient,
  session: Pick<
    GameSession,
    | "id"
    | "mode"
    | "seed"
    | "difficulty"
    | "totalRounds"
    | "locale"
    | "dailyChallengeId"
    | "animeId"
  >,
  roundNo: number,
  servedAt: Date,
): Promise<RoundCreateData> {
  if (session.mode === "daily") {
    const pick = await getDailyPickForSession(db, session, roundNo);
    return resolvePlannedPick(db, pick, session.seed, roundNo, servedAt);
  }

  // Trivia: sessiyada ishlatilgan savollar va shablonlarni hisobga olamiz
  // (savollar takrorlanmasin va bir xil turdagi savollar ketma-ket kelmasin).
  let usedQuestionIds: string[] | undefined;
  let usedTemplates: string[] | undefined;
  if (session.mode === "trivia" && roundNo > 1) {
    const previous = await db.gameRound.findMany({
      where: { sessionId: session.id, kind: "trivia" },
      select: { meta: true },
    });
    usedQuestionIds = [];
    for (const row of previous) {
      const meta = parseMeta(row);
      if (meta.kind === "trivia") usedQuestionIds.push(meta.questionId);
    }
    if (usedQuestionIds.length > 0) {
      const rows = await db.question.findMany({
        where: { id: { in: usedQuestionIds } },
        select: { id: true, dedupeKey: true },
      });
      usedTemplates = rows.map((row) => templateKeyOf({ id: row.id, dedupeKey: row.dedupeKey }));
    }
  }

  return prepareRegularRound(db, {
    mode: session.mode as PlayableMode,
    seed: session.seed,
    difficulty: difficultyForSessionRound(session, roundNo),
    totalRounds: session.totalRounds,
    locale: session.locale,
    roundNo,
    servedAt,
    animeId: session.animeId ?? null,
    usedQuestionIds,
    usedTemplates,
  });
}

function difficultyForSessionRound(
  session: Pick<GameSession, "seed" | "difficulty" | "totalRounds" | "mode">,
  roundNo: number,
): number {
  if (session.mode !== "daily" && isProgressiveSeed(session.seed)) {
    return progressiveDifficultyForRound(roundNo, session.totalRounds);
  }
  return session.difficulty;
}

/* ────────────────────────── Session creation ────────────────────────── */

export async function createSessionWithFirstRound(input: {
  userId: string | null;
  mode: AnyGameMode;
  difficulty: number;
  totalRounds: number;
  locale: Locale;
  seed: string;
  dailyChallengeId?: string | null;
  animeId?: string | null;
  animeTitle?: string | null;
  firstRound: RoundCreateData;
  now?: Date;
}): Promise<StartGameResponse> {
  const now = input.now ?? new Date();
  const session = await prisma.gameSession.create({
    data: {
      userId: input.userId,
      mode: input.mode,
      difficulty: input.difficulty,
      totalRounds: input.totalRounds,
      locale: input.locale,
      seed: input.seed,
      dailyChallengeId: input.dailyChallengeId ?? null,
      animeId: input.animeId ?? null,
      startedAt: now,
      rounds: {
        create: {
          roundNo: input.firstRound.roundNo,
          kind: input.firstRound.kind,
          payload: input.firstRound.payload,
          answerRef: input.firstRound.answerRef,
          meta: input.firstRound.meta,
          revealLevel: input.firstRound.revealLevel,
          hintsUsed: input.firstRound.hintsUsed,
          servedAt: input.firstRound.servedAt,
        },
      },
    },
    include: { rounds: true },
  });

  const round = session.rounds[0];
  if (!round) throw new GameError("generic", 500);
  const firstDifficulty = difficultyForSessionRound(session, round.roundNo);
  return {
    session: toPublicSession(session, input.animeTitle ?? null),
    round: buildPublicRound(round, firstDifficulty),
  };
}

export async function createGame(
  input: {
    mode: PlayableMode;
    difficulty: number;
    rounds: number;
    locale: Locale;
    animeId?: string | null;
    progressive?: boolean;
  },
  user: EngineUser,
): Promise<StartGameResponse> {
  if (!(ALLOWED_ROUNDS as readonly number[]).includes(input.rounds)) {
    throw new GameError("invalidInput", 400);
  }
  if (input.difficulty < 1 || input.difficulty > 5) {
    throw new GameError("invalidInput", 400);
  }

  const animeId = input.animeId?.trim() || null;
  if (animeId && input.mode !== "trivia") {
    throw new GameError("invalidInput", 400);
  }
  let animeTitle: string | null = null;
  if (animeId) {
    const anime = await prisma.anime.findUnique({
      where: { id: animeId },
      select: { titleRomaji: true, titleEnglish: true },
    });
    if (!anime) throw new GameError("notFound", 404);
    animeTitle = anime.titleEnglish || anime.titleRomaji;
    const available = await prisma.question.count({
      where: {
        status: "approved",
        locale: input.locale,
        animeId,
        NOT: [
          { dedupeKey: { startsWith: "gen:same-year:" } },
          { dedupeKey: { startsWith: "gen:earlier:" } },
        ],
      },
    });
    if (available < input.rounds) {
      throw new GameError("notEnoughQuestions", 409);
    }
  }

  const seed = encodeProgressiveSeed(randomBytes(8).toString("hex"), input.progressive);
  const now = new Date();
  const initialDifficulty = input.progressive
    ? progressiveDifficultyForRound(1, input.rounds)
    : input.difficulty;
  const firstRound = await prepareRegularRound(prisma, {
    mode: input.mode,
    seed,
    difficulty: initialDifficulty,
    totalRounds: input.rounds,
    locale: input.locale,
    roundNo: 1,
    servedAt: now,
    animeId,
  });

  return createSessionWithFirstRound({
    userId: user?.id ?? null,
    mode: input.mode,
    difficulty: input.difficulty,
    totalRounds: input.rounds,
    locale: input.locale,
    seed,
    animeId,
    animeTitle,
    firstRound,
    now,
  });
}

/* ────────────────────────── pg_trgm tekshiruvi ────────────────────────── */

async function pgTrigramMatches(
  tx: Prisma.TransactionClient,
  answer: string,
  accepted: readonly string[],
): Promise<boolean> {
  const input = normalizeAnswer(answer);
  if (!input || accepted.length === 0) return false;
  const compact = input.replace(/\s+/g, "");
  const candidates = accepted.map((candidate) => normalizeAnswer(candidate)).filter(Boolean);
  if (candidates.length === 0) return false;

  try {
    const rows = await tx.$queryRaw<Array<{ matched: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM unnest(${candidates}::text[]) AS cand
        WHERE similarity(${input}, cand) >= 0.85
           OR similarity(${compact}, replace(cand, ' ', '')) >= 0.85
      ) AS matched
    `;
    return rows[0]?.matched === true;
  } catch {
    return false;
  }
}

async function verifyTypedAnswer(
  tx: Prisma.TransactionClient,
  answer: string,
  accepted: readonly string[],
): Promise<boolean> {
  if (verifyAnswer(answer, accepted)) return true;
  // pg_trgm ba’zi holatlarda JS trigramdan biroz farq qilishi mumkin.
  if (await pgTrigramMatches(tx, answer, accepted)) return true;
  // So‘z tartibidan qat’i nazar aniq moslik (pg_trgm tartibga sezgir).
  const inputTokens = sortedTokens(answer);
  if (inputTokens) {
    for (const candidate of accepted) {
      if (sortedTokens(candidate) === inputTokens) return true;
    }
  }
  return false;
}

/* ────────────────────────── Summary ────────────────────────── */

function correctAnswerFromMeta(meta: RoundMeta): string {
  if (meta.kind === "character") return meta.answer;
  if (meta.kind === "trivia") return meta.correctText;
  return meta.answer;
}

function extractUserAnswer(round: GameRound): string | null {
  const value = round.userAnswer as { text?: unknown; optionId?: unknown } | null;
  if (!value || typeof value !== "object") return null;
  if (typeof value.text === "string" && value.text.trim()) return value.text;
  if (typeof value.optionId === "string") return value.optionId;
  return null;
}

function buildSummary(
  session: GameSession,
  rounds: GameRound[],
  extras: { level: number; leveledUp: boolean; newLevel: number | null; daily?: DailyResultInfo },
): GameSummary {
  const breakdown: RoundBreakdown[] = rounds.map((round) => {
    const answered = round.answeredAt !== null;
    const meta = parseMeta(round);
    return {
      roundNo: round.roundNo,
      kind: roundKind(round),
      answered,
      isCorrect: round.isCorrect === true,
      score: round.score,
      timeMs: round.timeMs,
      hintsUsed: round.hintsUsed,
      revealLevel: round.revealLevel,
      // Javob berilmagan raundning to‘g‘ri javobi mijozga chiqmaydi.
      correctAnswer: answered ? correctAnswerFromMeta(meta) : "",
      userAnswer: extractUserAnswer(round),
    };
  });

  const answeredRounds = breakdown.filter((round) => round.answered).length;
  return {
    sessionId: session.id,
    mode: session.mode,
    difficulty: session.difficulty,
    totalRounds: session.totalRounds,
    answeredRounds,
    score: session.score,
    correctCount: session.correctCount,
    accuracy:
      session.totalRounds > 0
        ? Math.round((session.correctCount / session.totalRounds) * 100)
        : 0,
    xpEarned: session.xpEarned,
    level: extras.level,
    leveledUp: extras.leveledUp,
    newLevel: extras.newLevel,
    status: "finished",
    rounds: breakdown,
    ...(extras.daily ? { daily: extras.daily } : {}),
  };
}

async function finalizeSessionTx(
  tx: Prisma.TransactionClient,
  session: GameSession,
  now: Date,
): Promise<{ summary: GameSummary; session: GameSession; finalizedNow: boolean }> {
  const rounds = await tx.gameRound.findMany({
    where: { sessionId: session.id },
    orderBy: { roundNo: "asc" },
  });
  const answered = rounds.filter((round) => round.answeredAt !== null);
  const totalScore = answered.reduce((sum, round) => sum + round.score, 0);
  const correctCount = answered.filter((round) => round.isCorrect === true).length;
  const xpEarned = xpFromScore(totalScore);

  const updated = await tx.gameSession.update({
    where: { id: session.id },
    data: {
      status: "finished",
      finishedAt: now,
      score: totalScore,
      correctCount,
      xpEarned,
    },
  });

  let daily: DailyResultInfo | undefined;
  if (updated.mode === "daily" && updated.userId) {
    daily = await recordDailyCompletion(tx, updated, rounds, now);
  }

  let level = levelFromXp(xpEarned);
  let leveledUp = false;
  let newLevel: number | null = null;

  if (updated.userId) {
    const before = await tx.userStats.findUnique({ where: { userId: updated.userId } });
    const after = await recalculateUserStats(tx, updated.userId);
    level = after.level;
    leveledUp = after.level > (before?.level ?? 0);
    newLevel = leveledUp ? after.level : null;
  }

  return {
    summary: buildSummary(updated, rounds, { level, leveledUp, newLevel, daily }),
    session: updated,
    finalizedNow: true,
  };
}

async function buildFinishedSummary(
  tx: Prisma.TransactionClient,
  session: GameSession,
): Promise<GameSummary> {
  const rounds = await tx.gameRound.findMany({
    where: { sessionId: session.id },
    orderBy: { roundNo: "asc" },
  });
  const stats = session.userId
    ? await tx.userStats.findUnique({ where: { userId: session.userId } })
    : null;
  return buildSummary(session, rounds, {
    level: stats?.level ?? levelFromXp(session.xpEarned),
    leveledUp: false,
    newLevel: null,
  });
}

/* ────────────────────────── Answer flow ────────────────────────── */

export async function answerGameRound(input: {
  sessionId: string;
  roundNo: number;
  answer: string;
  bonus?: string;
  skip?: boolean;
  user: EngineUser;
  now?: Date;
}): Promise<AnswerResponse> {
  const now = input.now ?? new Date();

  const outcome = await prisma.$transaction(
    async (tx): Promise<{ response: AnswerResponse; finalizedNow: boolean }> => {
      await lockSession(tx, input.sessionId);
      const session = await tx.gameSession.findUnique({ where: { id: input.sessionId } });
      if (!session) throw new GameError("notFound", 404);
      assertSessionAccess(session, input.user);
      if (session.status !== "active") throw new GameError("sessionFinished", 409);

      const round = await resolveCurrentRound(tx, input.sessionId, input.roundNo);
      const kind = roundKind(round);
      const timeLimitMs = ROUND_TIME_LIMIT_SEC[kind] * 1000;
      const rawElapsed = now.getTime() - round.servedAt.getTime();
      const timedOut = rawElapsed > timeLimitMs;
      const elapsedMs = Math.max(0, Math.min(rawElapsed, timeLimitMs));
      const suspicious = !timedOut && isSuspiciouslyFast(kind, elapsedMs);
      const meta = parseMeta(round);
      const cleanAnswer = input.answer.trim();
      const skipped = input.skip === true;
      const roundDifficulty = difficultyForSessionRound(session, round.roundNo);

      let result: RoundResult;

      if (kind === "character" && meta.kind === "character") {
        const attempts = Number.isFinite(meta.attempts) ? meta.attempts : 0;
        const maxAttempts = meta.maxAttempts > 0 ? meta.maxAttempts : 3;
        const currentReveal = clampRevealLevel(round.revealLevel);
        const bumpedReveal = clampRevealLevel(currentReveal + 1);
        const correct =
          !skipped && !timedOut && (await verifyTypedAnswer(tx, cleanAnswer, meta.accepted));

        if (skipped) {
          const nextMeta: CharacterRoundMeta = { ...meta, attempts: attempts + 1 };
          await tx.gameRound.update({
            where: { id: round.id },
            data: {
              isCorrect: false,
              answeredAt: now,
              timeMs: elapsedMs,
              score: 0,
              revealLevel: CHARACTER_CLEAR_LEVEL,
              userAnswer: { text: "", skipped: true },
              meta: nextMeta as unknown as Prisma.InputJsonValue,
            },
          });
          result = {
            roundNo: round.roundNo,
            kind,
            correct: false,
            finishedRound: true,
            timedOut: false,
            suspicious: false,
            score: 0,
            timeMs: elapsedMs,
            correctAnswer: meta.answer,
            imageUrl: characterImageUrl(meta.characterId, CHARACTER_CLEAR_LEVEL),
            animeTitle: meta.animeTitle,
            explanation: meta.animeTitle,
            revealLevel: CHARACTER_CLEAR_LEVEL,
            hintsUsed: round.hintsUsed,
          };
        } else if (correct) {
          const score = scoreCorrectAnswer({
            difficulty: roundDifficulty,
            timeLimitMs,
            elapsedMs,
            kind,
            hintsUsed: round.hintsUsed,
          }).score;
          await tx.gameRound.update({
            where: { id: round.id },
            data: {
              isCorrect: true,
              answeredAt: now,
              timeMs: elapsedMs,
              score,
              revealLevel: CHARACTER_CLEAR_LEVEL,
              userAnswer: { text: cleanAnswer, attempt: attempts + 1 },
              meta: { ...meta, attempts: attempts + 1 } as unknown as Prisma.InputJsonValue,
            },
          });
          result = {
            roundNo: round.roundNo,
            kind,
            correct: true,
            finishedRound: true,
            timedOut: false,
            suspicious,
            score,
            timeMs: elapsedMs,
            correctAnswer: meta.answer,
            imageUrl: characterImageUrl(meta.characterId, CHARACTER_CLEAR_LEVEL),
            animeTitle: meta.animeTitle,
            explanation: meta.animeTitle,
            revealLevel: CHARACTER_CLEAR_LEVEL,
            hintsUsed: round.hintsUsed,
            messageKey: suspicious ? "suspicious" : undefined,
          };
        } else if (!timedOut && attempts + 1 < maxAttempts) {
          const nextAttempts = attempts + 1;
          const nextMeta: CharacterRoundMeta = { ...meta, attempts: nextAttempts };
          await tx.gameRound.update({
            where: { id: round.id },
            data: {
              revealLevel: bumpedReveal,
              userAnswer: { text: cleanAnswer, attempt: nextAttempts },
              meta: nextMeta as unknown as Prisma.InputJsonValue,
            },
          });
          result = {
            roundNo: round.roundNo,
            kind,
            correct: false,
            finishedRound: false,
            timedOut: false,
            suspicious,
            score: 0,
            timeMs: elapsedMs,
            correctAnswer: null,
            imageUrl: characterImageUrl(meta.characterId, bumpedReveal),
            revealLevel: bumpedReveal,
            hintsUsed: round.hintsUsed,
            attemptsLeft: maxAttempts - nextAttempts,
            messageKey: suspicious ? "suspicious" : "wrongRetry",
          };
        } else {
          const nextAttempts = timedOut ? attempts : attempts + 1;
          const nextMeta: CharacterRoundMeta = { ...meta, attempts: nextAttempts };
          await tx.gameRound.update({
            where: { id: round.id },
            data: {
              isCorrect: false,
              answeredAt: now,
              timeMs: timedOut ? timeLimitMs : elapsedMs,
              score: 0,
              revealLevel: CHARACTER_CLEAR_LEVEL,
              userAnswer: { text: cleanAnswer, timedOut },
              meta: nextMeta as unknown as Prisma.InputJsonValue,
            },
          });
          result = {
            roundNo: round.roundNo,
            kind,
            correct: false,
            finishedRound: true,
            timedOut,
            suspicious,
            score: 0,
            timeMs: timedOut ? timeLimitMs : elapsedMs,
            correctAnswer: meta.answer,
            imageUrl: characterImageUrl(meta.characterId, CHARACTER_CLEAR_LEVEL),
            animeTitle: meta.animeTitle,
            explanation: meta.animeTitle,
            revealLevel: CHARACTER_CLEAR_LEVEL,
            hintsUsed: round.hintsUsed,
            messageKey: timedOut ? "timeUp" : undefined,
          };
        }
      } else if (kind === "trivia" && meta.kind === "trivia") {
        const payload = parsePayload(round) as Partial<TriviaRoundPayload>;
        const options = Array.isArray(payload.options) ? payload.options : [];
        const chosenOptionId = skipped || timedOut ? null : cleanAnswer;
        const correct = chosenOptionId !== null && chosenOptionId === meta.correctOptionId;
        const chosenText = options.find((option) => option.id === chosenOptionId)?.text ?? null;
        const score = correct
          ? scoreCorrectAnswer({
              difficulty: roundDifficulty,
              timeLimitMs,
              elapsedMs,
              kind,
              hintsUsed: 0,
            }).score
          : 0;

        await tx.gameRound.update({
          where: { id: round.id },
          data: {
            isCorrect: correct,
            answeredAt: now,
            timeMs: elapsedMs,
            score,
            userAnswer: { optionId: chosenOptionId, text: chosenText, ...(skipped ? { skipped: true } : {}) },
          },
        });
        result = {
          roundNo: round.roundNo,
          kind,
          correct,
          finishedRound: true,
          timedOut: !skipped && timedOut,
          suspicious: !skipped && suspicious,
          score,
          timeMs: elapsedMs,
          correctAnswer: meta.correctText,
          correctOptionId: meta.correctOptionId,
          explanation: meta.explanation,
          messageKey: !skipped && timedOut ? "timeUp" : !skipped && suspicious ? "suspicious" : undefined,
        };
      } else if (kind === "opening" && meta.kind === "opening") {
        const stageNo = clampOpeningStage(round.revealLevel);
        const correct = !timedOut && (await verifyTypedAnswer(tx, cleanAnswer, meta.accepted));
        const bonusCorrect =
          correct && typeof input.bonus === "string" && input.bonus.trim().length > 0
            ? verifyBonusSong(input.bonus, meta.songTitle)
            : null;
        const score = correct
          ? scoreCorrectAnswer({
              difficulty: roundDifficulty,
              timeLimitMs,
              elapsedMs,
              kind,
              hintsUsed: 0,
              stageNo,
            }).score
          : 0;

        await tx.gameRound.update({
          where: { id: round.id },
          data: {
            isCorrect: correct,
            answeredAt: now,
            timeMs: elapsedMs,
            score,
            userAnswer: {
              text: cleanAnswer,
              bonus: input.bonus?.trim() || null,
              timedOut,
            },
          },
        });
        result = {
          roundNo: round.roundNo,
          kind,
          correct,
          finishedRound: true,
          timedOut,
          suspicious,
          score,
          timeMs: elapsedMs,
          correctAnswer: meta.answer,
          songTitle: meta.songTitle,
          artist: meta.artist,
          bonusCorrect,
          explanation: meta.source,
          revealLevel: stageNo,
          messageKey: timedOut ? "timeUp" : suspicious ? "suspicious" : undefined,
        };
      } else {
        throw new GameError("generic", 500, "Raund ma’lumotlari mos emas");
      }

      const activeSession = await tx.gameSession.update({
        where: { id: session.id },
        data: {
          score: session.score + result.score,
          correctCount: session.correctCount + (result.correct ? 1 : 0),
        },
      });

      let nextRound: PublicRound | null = null;
      let summary: GameSummary | undefined;
      let currentSession = activeSession;
      let finalizedNow = false;

      if (!result.finishedRound) {
        // Qahramon raundida noto‘g‘ri urinish: raund davom etadi, keyingi raund ochilmaydi.
      } else if (round.roundNo < session.totalRounds) {
        const nextData = await prepareRoundForSession(tx, activeSession, round.roundNo + 1, now);
        const nextRow = await tx.gameRound.create({
          data: { sessionId: session.id, ...nextData },
        });
        nextRound = buildPublicRound(
          nextRow,
          difficultyForSessionRound(activeSession, nextRow.roundNo),
        );
      } else {
        const finalized = await finalizeSessionTx(tx, activeSession, now);
        summary = finalized.summary;
        currentSession = finalized.session;
        finalizedNow = true;
      }

      let animeTitle: string | null = null;
      if (activeSession.animeId) {
        const anime = await tx.anime.findUnique({
          where: { id: activeSession.animeId },
          select: { titleRomaji: true, titleEnglish: true },
        });
        animeTitle = anime ? anime.titleEnglish || anime.titleRomaji : null;
      }

      return {
        response: {
          result,
          session: toPublicSession(currentSession, animeTitle),
          nextRound,
          ...(summary ? { summary } : {}),
        },
        finalizedNow,
      };
    },
    { timeout: 20_000 },
  );

  if (outcome.finalizedNow) {
    await onSessionFinished(input.sessionId);
  }
  return outcome.response;
}

/* ────────────────────────── Hint / stage flow ────────────────────────── */

export async function requestRoundHint(input: {
  sessionId: string;
  roundNo: number;
  user: EngineUser;
  now?: Date;
}): Promise<HintResponse> {
  const now = input.now ?? new Date();

  return prisma.$transaction(async (tx) => {
    await lockSession(tx, input.sessionId);
    const session = await tx.gameSession.findUnique({ where: { id: input.sessionId } });
    if (!session) throw new GameError("notFound", 404);
    assertSessionAccess(session, input.user);
    if (session.status !== "active") throw new GameError("sessionFinished", 409);

    const round = await resolveCurrentRound(tx, input.sessionId, input.roundNo);
    const kind = roundKind(round);
    const timeLimitMs = ROUND_TIME_LIMIT_SEC[kind] * 1000;
    if (now.getTime() - round.servedAt.getTime() > timeLimitMs) {
      throw new GameError("sessionExpired", 409);
    }
    const meta = parseMeta(round);

    if (kind === "character" && meta.kind === "character") {
      if (round.hintsUsed >= CHARACTER_MAX_HINTS) throw new GameError("hintLimit", 400);
      const nextHints = round.hintsUsed + 1;
      const currentReveal = clampRevealLevel(round.revealLevel);
      const nextReveal =
        currentReveal < 3 ? clampRevealLevel(currentReveal + 1) : currentReveal;
      await tx.gameRound.update({
        where: { id: round.id },
        data: { hintsUsed: nextHints, revealLevel: nextReveal },
      });
      const hint: CharacterHint = hintForCharacter(meta, nextHints);
      return {
        roundNo: round.roundNo,
        kind: "character" as const,
        hintsUsed: nextHints,
        maxHints: CHARACTER_MAX_HINTS,
        revealLevel: nextReveal,
        imageUrl: characterImageUrl(meta.characterId, nextReveal),
        hint,
      };
    }

    if (kind === "opening" && meta.kind === "opening") {
      const currentStage = clampOpeningStage(round.revealLevel);
      const maxStage = OPENING_STAGES.length - 1;
      if (currentStage >= maxStage) throw new GameError("hintLimit", 400);
      const nextStage = currentStage + 1;
      const stageSec = OPENING_STAGES[nextStage] ?? OPENING_STAGES[OPENING_STAGES.length - 1] ?? 15;
      await tx.gameRound.update({
        where: { id: round.id },
        data: { revealLevel: nextStage },
      });
      return {
        roundNo: round.roundNo,
        kind: "opening" as const,
        hintsUsed: round.hintsUsed,
        maxHints: maxStage,
        revealLevel: nextStage,
        stageSec,
        audioUrl: openingAudioUrl(meta.openingId, stageSec),
      };
    }

    throw new GameError("hintLimit", 400);
  });
}

/* ────────────────────────── Finish flow ────────────────────────── */

export async function finishGame(input: {
  sessionId: string;
  user: EngineUser;
  now?: Date;
}): Promise<GameSummary> {
  const now = input.now ?? new Date();

  const outcome = await prisma.$transaction(
    async (tx): Promise<{ summary: GameSummary; finalizedNow: boolean }> => {
      await lockSession(tx, input.sessionId);
      const session = await tx.gameSession.findUnique({ where: { id: input.sessionId } });
      if (!session) throw new GameError("notFound", 404);
      assertSessionAccess(session, input.user);

      if (session.status === "finished") {
        return { summary: await buildFinishedSummary(tx, session), finalizedNow: false };
      }
      if (session.status === "abandoned") {
        throw new GameError("sessionFinished", 409);
      }

      const finalized = await finalizeSessionTx(tx, session, now);
      return { summary: finalized.summary, finalizedNow: true };
    },
    { timeout: 20_000 },
  );

  if (outcome.finalizedNow) {
    await onSessionFinished(input.sessionId);
  }
  return outcome.summary;
}
