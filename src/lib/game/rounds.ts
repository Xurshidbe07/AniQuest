import type { GameRound } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import {
  CHARACTER_CLEAR_LEVEL,
  CHARACTER_MAX_ATTEMPTS,
  CHARACTER_MAX_HINTS,
  CHARACTER_REVEAL_LEVELS,
  OPENING_STAGES,
  ROUND_TIME_LIMIT_SEC,
  type CharacterHint,
  type PublicRound,
  type RoundKind,
} from "./types";
import { characterImageUrl, openingAudioUrl } from "./urls";

export type CharacterRoundMeta = {
  kind: "character";
  characterId: string;
  answer: string;
  accepted: string[];
  genre: string | null;
  year: number | null;
  firstLetter: string;
  nameLength: number;
  animeTitle: string;
  imageUrl: string;
  attempts: number;
  maxAttempts: number;
};

export type TriviaRoundPayload = {
  kind: "trivia";
  question: string;
  category: string;
  options: Array<{ id: string; text: string }>;
};

export type TriviaRoundMeta = {
  kind: "trivia";
  questionId: string;
  correctOptionId: string;
  correctText: string;
  explanation: string;
  category: string;
  difficulty: number;
};

export type OpeningRoundMeta = {
  kind: "opening";
  openingId: string;
  animeId: string;
  answer: string;
  accepted: string[];
  songTitle: string | null;
  artist: string | null;
  source: string;
  sourceUrl: string | null;
};

export type RoundMeta = CharacterRoundMeta | TriviaRoundMeta | OpeningRoundMeta;

export function roundKind(round: Pick<GameRound, "kind">): RoundKind {
  if (round.kind === "character" || round.kind === "trivia" || round.kind === "opening") {
    return round.kind;
  }
  return "trivia";
}

export function parseMeta(round: Pick<GameRound, "meta">): RoundMeta {
  return round.meta as unknown as RoundMeta;
}

export function parsePayload(round: Pick<GameRound, "payload">): Record<string, unknown> {
  const payload = round.payload;
  return payload && typeof payload === "object" && !Array.isArray(payload)
    ? (payload as Record<string, unknown>)
    : {};
}

export function clampRevealLevel(level: number): number {
  return Math.min(CHARACTER_REVEAL_LEVELS, Math.max(1, Math.floor(level || 1)));
}

export function clampOpeningStage(stageNo: number): number {
  return Math.min(OPENING_STAGES.length - 1, Math.max(0, Math.floor(stageNo || 0)));
}

/** Qahramon uchun yordam matni (1: janr, 2: yil, 3: birinchi harf va uzunlik). */
export function hintForCharacter(meta: CharacterRoundMeta, hintIndex: number): CharacterHint {
  if (hintIndex <= 1) {
    return { index: 1, type: "genre", value: meta.genre ?? "—" };
  }
  if (hintIndex === 2) {
    return { index: 2, type: "year", value: meta.year ?? "—" };
  }
  return {
    index: 3,
    type: "firstLetter",
    firstLetter: meta.firstLetter,
    nameLength: meta.nameLength,
  };
}

/**
 * DB dagi raundni klientga xavfsiz ko‘rinishga aylantiradi.
 * `meta` (to‘g‘ri javob, izoh) hech qachon bu yerga chiqmaydi.
 */
export function buildPublicRound(
  round: GameRound,
  sessionDifficulty?: number,
  _now: Date = new Date(),
): PublicRound {
  const kind = roundKind(round);
  const timeLimitSec = ROUND_TIME_LIMIT_SEC[kind];
  const servedAt = round.servedAt.toISOString();
  const deadlineAt = new Date(round.servedAt.getTime() + timeLimitSec * 1000).toISOString();
  const meta = parseMeta(round);

  if (kind === "character" && meta.kind === "character") {
    const revealLevel = round.answeredAt
      ? CHARACTER_CLEAR_LEVEL
      : clampRevealLevel(round.revealLevel);
    return {
      roundNo: round.roundNo,
      kind: "character",
      difficulty: roundDifficulty(round, sessionDifficulty),
      timeLimitSec,
      maxHints: CHARACTER_MAX_HINTS,
      imageUrl: characterImageUrl(meta.characterId, revealLevel),
      revealLevel,
      servedAt,
      deadlineAt,
    };
  }

  if (kind === "opening" && meta.kind === "opening") {
    const stageNo = clampOpeningStage(round.revealLevel);
    return {
      roundNo: round.roundNo,
      kind: "opening",
      difficulty: roundDifficulty(round, sessionDifficulty),
      timeLimitSec,
      maxHints: OPENING_STAGES.length - 1,
      stageNo,
      maxStageNo: OPENING_STAGES.length - 1,
      stageSec: OPENING_STAGES[stageNo] ?? OPENING_STAGES[0],
      audioUrl: openingAudioUrl(meta.openingId, OPENING_STAGES[stageNo] ?? OPENING_STAGES[0]),
      servedAt,
      deadlineAt,
    };
  }

  const payload = parsePayload(round) as Partial<TriviaRoundPayload>;
  const options = Array.isArray(payload.options) ? payload.options : [];
  return {
    roundNo: round.roundNo,
    kind: "trivia",
    difficulty: roundDifficulty(round, sessionDifficulty),
    timeLimitSec,
    maxHints: 0,
    question: typeof payload.question === "string" ? payload.question : "",
    category: typeof payload.category === "string" ? payload.category : "general",
    options,
    servedAt,
    deadlineAt,
  };
}

function roundDifficulty(round: Pick<GameRound, "meta">, override?: number): number {
  if (typeof override === "number") return override;
  const meta = round.meta as { difficulty?: unknown } | null;
  if (meta && typeof meta === "object" && typeof meta.difficulty === "number") return meta.difficulty;
  return 3;
}

/** yangi qahramon raundi uchun boshlang‘ich DB maydonlari. */
export function initialCharacterRoundFields() {
  return {
    revealLevel: 1,
    hintsUsed: 0,
    meta: {} as Prisma.InputJsonValue,
  };
}

export { CHARACTER_MAX_ATTEMPTS };
