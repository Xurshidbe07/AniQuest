import type { Prisma, PrismaClient } from "@prisma/client";
import { seededShuffle } from "./seed";
import {
  buildAcceptedAnimeNames,
  buildAcceptedCharacterNames,
  normalizeAnswer,
} from "./verify";
import { GameError } from "./errors";
import { ANSWER_IS_ANIME_PREFIXES, orderTriviaCandidates } from "./trivia-pool";
import { findFranchise } from "@/lib/trivia/franchises";
import { CHARACTER_MAX_ATTEMPTS } from "./types";
import type {
  CharacterRoundMeta,
  OpeningRoundMeta,
  RoundMeta,
  TriviaRoundMeta,
  TriviaRoundPayload,
} from "./rounds";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export type RoundCreateData = {
  roundNo: number;
  kind: "character" | "trivia" | "opening";
  payload: Prisma.InputJsonValue;
  answerRef: string;
  meta: Prisma.InputJsonValue;
  revealLevel: number;
  hintsUsed: number;
  servedAt: Date;
};

type CharacterWithAnime = Prisma.CharacterGetPayload<{ include: { anime: true } }>;
type TriviaWithOptions = Prisma.QuestionGetPayload<{ include: { options: true } }>;
type OpeningWithAnime = Prisma.OpeningGetPayload<{ include: { anime: true } }>;

function firstLetterOf(name: string): string {
  const match = name.match(/[\p{L}\p{N}]/u);
  return (match?.[0] ?? "?").toLocaleUpperCase();
}

export function buildCharacterRound(
  character: CharacterWithAnime,
  roundNo: number,
  servedAt: Date,
): RoundCreateData {
  const compact = normalizeAnswer(character.nameFull).replace(/\s+/g, "");
  const meta: CharacterRoundMeta = {
    kind: "character",
    characterId: character.id,
    answer: character.nameFull,
    accepted: buildAcceptedCharacterNames(character.nameFull, character.altNames),
    genre: character.anime.genres[0] ?? null,
    year: character.anime.year,
    firstLetter: firstLetterOf(character.nameFull),
    nameLength: Array.from(compact).length,
    animeTitle: character.anime.titleEnglish || character.anime.titleRomaji,
    imageUrl: character.imageUrl,
    attempts: 0,
    maxAttempts: CHARACTER_MAX_ATTEMPTS,
  };

  return {
    roundNo,
    kind: "character",
    payload: { kind: "character" } satisfies Prisma.InputJsonObject,
    answerRef: character.id,
    meta: meta as unknown as Prisma.InputJsonValue,
    revealLevel: 1,
    hintsUsed: 0,
    servedAt,
  };
}

export function buildTriviaRound(
  question: TriviaWithOptions,
  seed: string,
  roundNo: number,
  servedAt: Date,
): RoundCreateData {
  const validOptions = question.options.filter((option) => option.text.trim().length > 0);
  const correctOptions = validOptions.filter((option) => option.isCorrect);
  if (validOptions.length < 2 || correctOptions.length !== 1) {
    throw new GameError("noQuestions", 409, "Savol variantlari noto‘g‘ri sozlangan");
  }
  const correct = correctOptions[0]!;
  const shuffled = seededShuffle(validOptions, `${seed}:options:${question.id}`);
  const payload: TriviaRoundPayload = {
    kind: "trivia",
    question: question.text,
    category: question.category,
    options: shuffled.map((option) => ({ id: option.id, text: option.text })),
  };
  const meta: TriviaRoundMeta = {
    kind: "trivia",
    questionId: question.id,
    correctOptionId: correct.id,
    correctText: correct.text,
    explanation: question.explanation,
    category: question.category,
    difficulty: question.difficulty,
  };

  return {
    roundNo,
    kind: "trivia",
    payload: payload as unknown as Prisma.InputJsonValue,
    answerRef: correct.id,
    meta: meta as unknown as Prisma.InputJsonValue,
    revealLevel: 0,
    hintsUsed: 0,
    servedAt,
  };
}

export function buildOpeningRound(
  opening: OpeningWithAnime,
  roundNo: number,
  servedAt: Date,
): RoundCreateData {
  const anime = opening.anime;
  const accepted = buildAcceptedAnimeNames([
    anime.titleRomaji,
    anime.titleEnglish,
    anime.titleNative,
    ...anime.synonyms,
  ]);
  const meta: OpeningRoundMeta = {
    kind: "opening",
    openingId: opening.id,
    animeId: anime.id,
    answer: anime.titleEnglish || anime.titleRomaji,
    accepted,
    songTitle: opening.songTitle,
    artist: opening.artist,
    source: opening.source,
    sourceUrl: opening.sourceUrl,
  };

  return {
    roundNo,
    kind: "opening",
    payload: { kind: "opening" } satisfies Prisma.InputJsonObject,
    answerRef: opening.id,
    meta: meta as unknown as Prisma.InputJsonValue,
    revealLevel: 0,
    hintsUsed: 0,
    servedAt,
  };
}

export async function pickCharacter(
  db: DbClient,
  seed: string,
  difficulty: number,
  roundNo: number,
): Promise<CharacterWithAnime> {
  const candidates = await db.character.findMany({
    where: { difficulty },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  if (candidates.length === 0) throw new GameError("noCharacters", 409);

  const ordered = seededShuffle(candidates, `${seed}:characters:${difficulty}`).map((row) => row.id);
  const chosenId = ordered[(roundNo - 1) % ordered.length];
  if (!chosenId) throw new GameError("noCharacters", 409);

  const character = await db.character.findUnique({
    where: { id: chosenId },
    include: { anime: true },
  });
  if (!character) throw new GameError("noCharacters", 409);
  return character;
}

export type PickTriviaOptions = {
  animeId?: string | null;
  /** Sessiyada allaqachon berilgan trivia savollari (takrorlanmasligi uchun). */
  usedQuestionIds?: readonly string[];
  /** Sessiyada allaqachon uchragan shablon turlari (rotatsiya uchun). */
  usedTemplates?: readonly string[];
};

async function franchiseAnimeIds(db: DbClient, animeId: string): Promise<string[]> {
  const anime = await db.anime.findUnique({
    where: { id: animeId },
    select: { titleRomaji: true },
  });
  const franchise = anime ? findFranchise(anime.titleRomaji) : undefined;
  if (!franchise) return [animeId];
  const rows = await db.anime.findMany({
    where: { titleRomaji: { in: [...franchise.anime] } },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

/**
 * Anime tanlanganda beriladigan savollar: franshizaning barcha fasl va filmlari,
 * javobi shu animening o‘zi bo‘lgan savollarsiz.
 */
export async function animeQuestionWhere(db: DbClient, animeId: string) {
  return {
    animeId: { in: await franchiseAnimeIds(db, animeId) },
    // Admin qo‘shgan savollarda dedupeKey yo‘q — SQL’da NULL alohida tekshiriladi.
    OR: [
      { dedupeKey: null },
      { AND: ANSWER_IS_ANIME_PREFIXES.map((prefix) => ({ NOT: { dedupeKey: { startsWith: prefix } } })) },
    ],
  } satisfies Prisma.QuestionWhereInput;
}

export async function pickTrivia(
  db: DbClient,
  seed: string,
  difficulty: number,
  roundNo: number,
  totalRounds: number,
  locale: "uz" | "ru" | "en",
  options: PickTriviaOptions = {},
): Promise<TriviaWithOptions> {
  const candidates = await db.question.findMany({
    where: {
      status: "approved",
      locale,
      ...(options.animeId ? await animeQuestionWhere(db, options.animeId) : {}),
    },
    select: { id: true, difficulty: true, dedupeKey: true },
    orderBy: { id: "asc" },
  });
  if (candidates.length === 0) throw new GameError("noQuestions", 409);

  const ordered = orderTriviaCandidates(candidates, {
    seed,
    difficulty,
    locale,
    totalRounds,
    roundNo,
    animeId: options.animeId ?? null,
    usedQuestionIds: options.usedQuestionIds,
    usedTemplates: options.usedTemplates,
  });

  // Variantlari noto‘g‘ri sozlangan savol uchrasa, keyingi nomzodga o‘tamiz.
  const attempts = Math.min(ordered.length, 10);
  for (let index = 0; index < attempts; index++) {
    const candidate = ordered[index]!;
    const question = await db.question.findUnique({
      where: { id: candidate.id },
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });
    if (!question) continue;
    const validOptions = question.options.filter((option) => option.text.trim().length > 0);
    const correctOptions = validOptions.filter((option) => option.isCorrect);
    if (validOptions.length >= 2 && correctOptions.length === 1 && question.text.trim().length > 0) {
      return question;
    }
  }
  throw new GameError("noQuestions", 409);
}

export async function pickOpening(
  db: DbClient,
  seed: string,
  roundNo: number,
  totalRounds: number,
): Promise<OpeningWithAnime> {
  const openings = await db.opening.findMany({
    where: { status: "ready" },
    include: { anime: true },
    orderBy: { id: "asc" },
  });
  if (openings.length < totalRounds || openings.length === 0) {
    throw new GameError("noOpenings", 409);
  }
  const shuffled = seededShuffle(openings, `${seed}:openings`);
  const chosen = shuffled[(roundNo - 1) % shuffled.length];
  if (!chosen) throw new GameError("noOpenings", 409);
  return chosen;
}

export type RegularRoundRequest = {
  mode: "character" | "trivia" | "opening";
  seed: string;
  difficulty: number;
  totalRounds: number;
  locale: "uz" | "ru" | "en";
  roundNo: number;
  servedAt: Date;
  animeId?: string | null;
  usedQuestionIds?: readonly string[];
  usedTemplates?: readonly string[];
};

/** Oddiy (kunlik bo‘lmagan) sessiya uchun navbatdagi raund ma’lumotlarini tayyorlaydi. */
export async function prepareRegularRound(
  db: DbClient,
  request: RegularRoundRequest,
): Promise<RoundCreateData> {
  const { mode, seed, difficulty, totalRounds, locale, roundNo, servedAt } = request;

  if (mode === "character") {
    const character = await pickCharacter(db, seed, difficulty, roundNo);
    return buildCharacterRound(character, roundNo, servedAt);
  }
  if (mode === "trivia") {
    const question = await pickTrivia(db, seed, difficulty, roundNo, totalRounds, locale, {
      animeId: request.animeId ?? null,
      usedQuestionIds: request.usedQuestionIds,
      usedTemplates: request.usedTemplates,
    });
    return buildTriviaRound(question, seed, roundNo, servedAt);
  }
  const opening = await pickOpening(db, seed, roundNo, totalRounds);
  return buildOpeningRound(opening, roundNo, servedAt);
}

export function metaKind(meta: RoundMeta): RoundMeta["kind"] {
  return meta.kind;
}
