import { describe, expect, it } from "vitest";
import {
  baseScore,
  difficultyMultiplier,
  hintPenalty,
  isSuspiciouslyFast,
  openingStageFactor,
  scoreCorrectAnswer,
  timeBonus,
} from "@/lib/game/scoring";
import {
  createRng,
  encodeProgressiveSeed,
  isProgressiveSeed,
  previousDateString,
  progressiveDifficultyForRound,
  seededShuffle,
  tashkentDateString,
} from "@/lib/game/seed";

describe("scoring", () => {
  it("qiyinlik multiplikatorlari spec bo‘yicha", () => {
    expect(difficultyMultiplier(1)).toBe(1);
    expect(difficultyMultiplier(3)).toBe(1.5);
    expect(difficultyMultiplier(5)).toBe(2);
    expect(baseScore(3)).toBe(150);
    expect(baseScore(5)).toBe(200);
  });

  it("yordam jarimasi 20% dan maksimum 60% gacha", () => {
    expect(hintPenalty(0)).toBe(0);
    expect(hintPenalty(1)).toBeCloseTo(0.2);
    expect(hintPenalty(3)).toBeCloseTo(0.6);
    expect(hintPenalty(10)).toBeCloseTo(0.6);
  });

  it("tezlik bonusi 0..30% oralig‘ida", () => {
    expect(timeBonus(0, 20_000)).toBeCloseTo(0.3);
    expect(timeBonus(10_000, 20_000)).toBeCloseTo(0.15);
    expect(timeBonus(20_000, 20_000)).toBe(0);
    expect(timeBonus(50_000, 20_000)).toBe(0);
  });

  it("to‘g‘ri javob ballini hisoblaydi: 3 qiyinlik, 0 hints, darhol javob", () => {
    const result = scoreCorrectAnswer({
      difficulty: 3,
      timeLimitMs: 20_000,
      elapsedMs: 0,
      kind: "trivia",
      hintsUsed: 0,
    });
    expect(result.base).toBe(150);
    expect(result.score).toBe(195);
  });

  it("yordam va vaqtni birga hisobga oladi", () => {
    const result = scoreCorrectAnswer({
      difficulty: 3,
      timeLimitMs: 20_000,
      elapsedMs: 10_000,
      kind: "character",
      hintsUsed: 2,
    });
    // 150 * 0.6 * 1.15 = 103.5 → 104
    expect(result.hintPenalty).toBeCloseTo(0.4);
    expect(result.timeBonus).toBeCloseTo(0.15);
    expect(result.score).toBe(104);
  });

  it("opening bosqichlari ballni kamaytiradi", () => {
    expect(openingStageFactor(0)).toBe(1);
    expect(openingStageFactor(1)).toBe(0.8);
    expect(openingStageFactor(2)).toBe(0.65);
    expect(openingStageFactor(3)).toBe(0.5);

    const early = scoreCorrectAnswer({
      difficulty: 3,
      timeLimitMs: 45_000,
      elapsedMs: 5_000,
      kind: "opening",
      hintsUsed: 0,
      stageNo: 0,
    });
    const full = scoreCorrectAnswer({
      difficulty: 3,
      timeLimitMs: 45_000,
      elapsedMs: 5_000,
      kind: "opening",
      hintsUsed: 0,
      stageNo: 3,
    });
    expect(early.score).toBeGreaterThan(full.score);
    expect(full.stageFactor).toBe(0.5);
  });

  it("juda tez javoblarni belgilaydi", () => {
    expect(isSuspiciouslyFast("trivia", 100)).toBe(true);
    expect(isSuspiciouslyFast("trivia", 500)).toBe(false);
    expect(isSuspiciouslyFast("opening", 400)).toBe(true);
  });
});

describe("seeded random", () => {
  it("bir xil seed bir xil natija beradi", () => {
    const items = Array.from({ length: 20 }, (_, index) => index);
    const first = seededShuffle(items, "seed-1");
    const second = seededShuffle(items, "seed-1");
    const other = seededShuffle(items, "seed-2");
    expect(first).toEqual(second);
    expect(first).not.toEqual(other);
    expect([...first].sort((a, b) => a - b)).toEqual(items);
  });

  it("rng 0..1 oralig‘ida qiymat qaytaradi", () => {
    const rng = createRng("abc");
    for (let i = 0; i < 100; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("Toshkent sanasi UTC+5 bo‘yicha hisoblanadi", () => {
    expect(tashkentDateString(new Date("2026-12-18T18:59:59Z"))).toBe("2026-12-18");
    expect(tashkentDateString(new Date("2026-12-18T19:00:00Z"))).toBe("2026-12-19");
    expect(previousDateString("2026-03-01")).toBe("2026-02-28");
    expect(previousDateString("2026-01-01")).toBe("2025-12-31");
  });

  it("aralash (osonidan qiyiniga) rejim raund qiyinligini oshirib boradi", () => {
    const encoded = encodeProgressiveSeed("abc123", true);
    expect(isProgressiveSeed(encoded)).toBe(true);
    expect(isProgressiveSeed("abc123")).toBe(false);

    // 10 raund: 1..4 oson (1), 5..7 o‘rta (3), 8..10 qiyin (5)
    expect(progressiveDifficultyForRound(1, 10)).toBe(1);
    expect(progressiveDifficultyForRound(4, 10)).toBe(1);
    expect(progressiveDifficultyForRound(5, 10)).toBe(3);
    expect(progressiveDifficultyForRound(7, 10)).toBe(3);
    expect(progressiveDifficultyForRound(8, 10)).toBe(5);
    expect(progressiveDifficultyForRound(10, 10)).toBe(5);

    // 5 raund: 1..2 oson (1), 3..4 o‘rta (3), 5 qiyin (5)
    expect(progressiveDifficultyForRound(1, 5)).toBe(1);
    expect(progressiveDifficultyForRound(2, 5)).toBe(1);
    expect(progressiveDifficultyForRound(3, 5)).toBe(3);
    expect(progressiveDifficultyForRound(4, 5)).toBe(3);
    expect(progressiveDifficultyForRound(5, 5)).toBe(5);
  });
});
