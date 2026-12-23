import { describe, expect, it } from "vitest";
import { GameError } from "@/lib/game/errors";
import {
  isHandWritten,
  orderTriviaCandidates,
  templateKeyOf,
  type TriviaCandidate,
} from "@/lib/game/trivia-pool";

const TEMPLATES = [
  "year",
  "studio",
  "genre",
  "genre-plus",
  "format",
  "episodes",
  "same-studio",
  "same-year",
  "same-format",
  "more-episodes",
  "earlier",
  "anime-character",
  "anime-character-missing",
  "character-anime",
] as const;

function buildPool(): TriviaCandidate[] {
  const pool: TriviaCandidate[] = [];
  for (const template of TEMPLATES) {
    for (let index = 0; index < 3; index++) {
      pool.push({
        id: `${template}-${index}`,
        difficulty: 3,
        dedupeKey: `gen:${template}:${template}-${index}:uz`,
      });
    }
  }
  return pool;
}

describe("templateKeyOf", () => {
  it("gen shablonlaridan tur nomini ajratadi", () => {
    expect(templateKeyOf({ id: "1", dedupeKey: "gen:same-year:abc:uz" })).toBe("gen:same-year");
    expect(templateKeyOf({ id: "1", dedupeKey: "gen:genre-plus:abc:uz" })).toBe("gen:genre-plus");
  });

  it("syujet savollarida franshiza kalitini oladi", () => {
    expect(templateKeyOf({ id: "1", dedupeKey: "lore:naruto:0a1b2c3d4e:uz" })).toBe("lore:naruto");
  });

  it("qo‘lda kiritilgan va curated savollarni alohida belgilaydi", () => {
    expect(templateKeyOf({ id: "q1", dedupeKey: null })).toBe("manual:q1");
    expect(templateKeyOf({ id: "q2", dedupeKey: "music:unravel:uz" })).toBe("music");
    expect(templateKeyOf({ id: "q3", dedupeKey: "plot:aot-titans:uz" })).toBe("plot");
  });
});

describe("orderTriviaCandidates", () => {
  const base = {
    seed: "seed-1",
    difficulty: 3,
    locale: "uz" as const,
    totalRounds: 10,
    roundNo: 1,
  };

  it("aniq qiyinlikdagi savollar yetarli bo‘lsa faqat ulardan tanlaydi", () => {
    const pool: TriviaCandidate[] = [
      ...Array.from({ length: 12 }, (_, index) => ({
        id: `hard-${index}`,
        difficulty: 3,
        dedupeKey: `gen:year:${index}:uz`,
      })),
      { id: "easy-1", difficulty: 1, dedupeKey: "gen:studio:easy:uz" },
    ];
    const ordered = orderTriviaCandidates(pool, base);
    expect(ordered.every((candidate) => candidate.difficulty === 3)).toBe(true);
    expect(ordered).toHaveLength(12);
  });

  it("aniq qiyinlikdagilar yetmasa barcha savollarga qaytadi", () => {
    const pool: TriviaCandidate[] = [
      { id: "hard-1", difficulty: 3, dedupeKey: "gen:year:1:uz" },
      { id: "easy-1", difficulty: 1, dedupeKey: "gen:studio:1:uz" },
      { id: "easy-2", difficulty: 2, dedupeKey: "gen:format:1:uz" },
    ];
    const ordered = orderTriviaCandidates(pool, { ...base, totalRounds: 5 });
    expect(ordered.map((candidate) => candidate.id).sort()).toEqual([
      "easy-1",
      "easy-2",
      "hard-1",
    ]);
  });

  it("deterministik: bir xil kirish bir xil tartib beradi", () => {
    const pool = buildPool();
    const options = { ...base, roundNo: 4 };
    const first = orderTriviaCandidates(pool, options).map((candidate) => candidate.id);
    const second = orderTriviaCandidates(pool, options).map((candidate) => candidate.id);
    expect(first).toEqual(second);
    const other = orderTriviaCandidates(pool, { ...options, seed: "seed-2" }).map(
      (candidate) => candidate.id,
    );
    expect(other).not.toEqual(first);
  });

  it("sessiya davomida savollar va shablonlar takrorlanmaydi", () => {
    const pool = buildPool();
    const usedIds: string[] = [];
    const usedTemplates: string[] = [];
    for (let roundNo = 1; roundNo <= 10; roundNo++) {
      const ordered = orderTriviaCandidates(pool, {
        ...base,
        roundNo,
        usedQuestionIds: usedIds,
        usedTemplates,
      });
      const chosen = ordered[0]!;
      expect(usedIds).not.toContain(chosen.id);
      expect(usedTemplates).not.toContain(templateKeyOf(chosen));
      usedIds.push(chosen.id);
      usedTemplates.push(templateKeyOf(chosen));
    }
    expect(new Set(usedTemplates).size).toBe(10);
  });

  it("aniq qiyinlikdagi shablonlar tugasa boshqa shablondagi savolni beradi", () => {
    const pool: TriviaCandidate[] = [
      { id: "a1", difficulty: 3, dedupeKey: "gen:year:a1:uz" },
      { id: "a2", difficulty: 3, dedupeKey: "gen:year:a2:uz" },
      { id: "b1", difficulty: 1, dedupeKey: "gen:studio:b1:uz" },
      { id: "c1", difficulty: 1, dedupeKey: "gen:format:c1:uz" },
    ];
    const ordered = orderTriviaCandidates(pool, {
      ...base,
      totalRounds: 3,
      roundNo: 2,
      usedQuestionIds: ["a1"],
      usedTemplates: ["gen:year"],
    });
    expect(templateKeyOf(ordered[0]!)).not.toBe("gen:year");
    expect(ordered[0]!.id).not.toBe("a1");
  });

  const lore = (franchise: string, index: number, difficulty = 3): TriviaCandidate => ({
    id: `${franchise}-${index}`,
    difficulty,
    dedupeKey: `lore:${franchise}:${index}:uz`,
  });

  function playSession(pool: TriviaCandidate[], totalRounds: number, difficulty = 3) {
    const usedIds: string[] = [];
    const usedTemplates: string[] = [];
    const chosen: TriviaCandidate[] = [];
    for (let roundNo = 1; roundNo <= totalRounds; roundNo++) {
      const [first] = orderTriviaCandidates(pool, {
        ...base,
        difficulty,
        totalRounds,
        roundNo,
        usedQuestionIds: usedIds,
        usedTemplates,
      });
      chosen.push(first!);
      usedIds.push(first!.id);
      usedTemplates.push(templateKeyOf(first!));
    }
    return chosen;
  }

  it("syujet savollari metama’lumot savollaridan oldin beriladi", () => {
    const pool = [
      ...buildPool(),
      ...["naruto", "bleach", "frieren"].flatMap((franchise) =>
        Array.from({ length: 4 }, (_, index) => lore(franchise, index, 1)),
      ),
    ];
    const chosen = playSession(pool, 15);
    expect(chosen.slice(0, 12).every((candidate) => candidate.dedupeKey!.startsWith("lore:"))).toBe(true);
    expect(chosen.slice(12).every((candidate) => candidate.dedupeKey!.startsWith("gen:"))).toBe(true);
    expect(new Set(chosen.map((candidate) => candidate.id)).size).toBe(15);
  });

  it("metama’lumot qoralamalari qo‘lda yozilgan hisoblanmaydi", () => {
    expect(isHandWritten({ dedupeKey: "ai:year:a1:uz" })).toBe(false);
    expect(isHandWritten({ dedupeKey: "ai:llm:uz:abc" })).toBe(false);
    expect(isHandWritten({ dedupeKey: "music:unravel:uz" })).toBe(true);
    expect(isHandWritten({ dedupeKey: null })).toBe(true);
  });

  it("aralash o‘yinda franshizalar navbat bilan keladi", () => {
    const pool = ["naruto", "bleach", "frieren", "haikyu", "jojo"].flatMap((franchise) =>
      Array.from({ length: 6 }, (_, index) => lore(franchise, index)),
    );
    const chosen = playSession(pool, 10);
    expect(new Set(chosen.slice(0, 5).map(templateKeyOf)).size).toBe(5);
    expect(new Set(chosen.map((candidate) => candidate.id)).size).toBe(10);
  });

  it("syujet savollarida tanlangan qiyinlikka yaqinlari birinchi", () => {
    const pool = [1, 2, 3, 4, 5].flatMap((difficulty) =>
      Array.from({ length: 4 }, (_, index) => lore(`f${difficulty}`, index, difficulty)),
    );
    const chosen = playSession(pool, 10, 5);
    expect(chosen.slice(0, 4).every((candidate) => candidate.difficulty === 5)).toBe(true);
    expect(chosen.slice(4, 8).every((candidate) => candidate.difficulty === 4)).toBe(true);
    expect(chosen.slice(8).every((candidate) => candidate.difficulty === 3)).toBe(true);
  });

  it("anime bo‘yicha savollar yetarli bo‘lmasa notEnoughQuestions xatosini tashlaydi", () => {
    const pool = buildPool().slice(0, 4);
    let error: unknown;
    try {
      orderTriviaCandidates(pool, { ...base, animeId: "anime-1", totalRounds: 5 });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(GameError);
    expect((error as GameError).code).toBe("notEnoughQuestions");
  });

  it("anime filtri yetarli savol bo‘lsa ishlaydi", () => {
    const pool = buildPool().slice(0, 15);
    const ordered = orderTriviaCandidates(pool, {
      ...base,
      animeId: "anime-1",
      totalRounds: 15,
    });
    expect(ordered).toHaveLength(15);
    const firstRound = orderTriviaCandidates(pool, {
      ...base,
      animeId: "anime-1",
      totalRounds: 15,
      roundNo: 3,
    });
    expect(firstRound[0]!.id).not.toBe(ordered[0]!.id);
  });
});
