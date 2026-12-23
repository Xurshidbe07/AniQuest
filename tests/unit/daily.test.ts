import { describe, expect, it } from "vitest";
import {
  addDaysToDateString,
  dateColumnToString,
  isoWeekKey,
  isValidDateString,
  msUntilNextTashkentMidnight,
  tashkentDateString,
  tashkentDayRangeUtc,
  tashkentWeekKey,
  tashkentWeekRangeUtc,
} from "@/lib/time";
import { computeNextStreak, effectiveStreak } from "@/lib/daily/streak";
import { buildDailyGrid, buildDailyPattern, normalizeDailyPattern } from "@/lib/daily/share";
import { buildDailyConfig, dailySeedForDate } from "@/lib/daily/selection";

describe("Toshkent vaqti yordamchilari", () => {
  it("UTC 18:59 va 19:00 — Toshkentda kun chegarasi (UTC+5)", () => {
    expect(tashkentDateString(new Date("2026-12-19T18:59:59.000Z"))).toBe("2026-12-19");
    expect(tashkentDateString(new Date("2026-12-19T19:00:00.000Z"))).toBe("2026-12-20");
  });

  it("sana formati va kalendar to‘g‘riligi", () => {
    expect(isValidDateString("2026-12-19")).toBe(true);
    expect(isValidDateString("2026-02-31")).toBe(false);
    expect(isValidDateString("not-a-date")).toBe(false);
  });

  it("sanaga kun qo‘shish oy/yil chegaralaridan o‘tadi", () => {
    expect(addDaysToDateString("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToDateString("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDaysToDateString("2024-02-28", 1)).toBe("2024-02-29");
  });

  it("Toshkent kuni UTC oralig‘i 19:00 dan 19:00 gacha", () => {
    const { start, end } = tashkentDayRangeUtc("2026-12-19");
    expect(start.toISOString()).toBe("2026-12-18T19:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-19T19:00:00.000Z");
    expect(end.getTime() - start.getTime()).toBe(24 * 60 * 60 * 1000);
  });

  it("ertangi yarim tungacha qolgan vaqt", () => {
    expect(msUntilNextTashkentMidnight(new Date("2026-12-19T18:59:00.000Z"))).toBe(60_000);
    expect(msUntilNextTashkentMidnight(new Date("2026-12-19T19:00:00.000Z"))).toBe(24 * 60 * 60 * 1000);
  });

  it("ISO hafta kaliti dushanbadan boshlanadi", () => {
    expect(isoWeekKey("2026-12-19")).toBe("2026-W51");
    expect(isoWeekKey("2026-01-01")).toBe("2026-W01");
    const week = tashkentWeekRangeUtc(new Date("2026-12-19T10:00:00.000Z"));
    expect(week.key).toBe("2026-W51");
    expect(week.startDate).toBe("2026-12-14");
    expect(week.start.toISOString()).toBe("2026-12-13T19:00:00.000Z");
    expect(tashkentWeekKey(new Date("2026-12-20T18:59:00.000Z"))).toBe("2026-W51");
    expect(tashkentWeekKey(new Date("2026-12-20T19:00:00.000Z"))).toBe("2026-W52");
  });

  it("Date ustunini YYYY-MM-DD ga aylantiradi", () => {
    expect(dateColumnToString(new Date("2026-12-19T00:00:00.000Z"))).toBe("2026-12-19");
    expect(dateColumnToString(null)).toBeNull();
  });
});

describe("Kunlik streak mantiqi", () => {
  it("birinchi o‘yin — streak 1", () => {
    expect(computeNextStreak({ lastPlayedDate: null, currentStreak: 0, bestStreak: 0 }, "2026-12-19")).toEqual({
      currentStreak: 1,
      bestStreak: 1,
      streakIncreased: true,
      streakBroken: false,
      streakReset: true,
    });
  });

  it("ketma-ket kun — streak +1 va bestStreak yangilanadi", () => {
    expect(computeNextStreak({ lastPlayedDate: "2026-12-18", currentStreak: 2, bestStreak: 2 }, "2026-12-19")).toEqual({
      currentStreak: 3,
      bestStreak: 3,
      streakIncreased: true,
      streakBroken: false,
      streakReset: false,
    });
    expect(computeNextStreak({ lastPlayedDate: "2026-12-18", currentStreak: 2, bestStreak: 5 }, "2026-12-19")).toEqual({
      currentStreak: 3,
      bestStreak: 5,
      streakIncreased: true,
      streakBroken: false,
      streakReset: false,
    });
  });

  it("o‘sha kuni takroran — o‘zgarmaydi", () => {
    const result = computeNextStreak({ lastPlayedDate: "2026-12-19", currentStreak: 4, bestStreak: 7 }, "2026-12-19");
    expect(result.currentStreak).toBe(4);
    expect(result.bestStreak).toBe(7);
    expect(result.streakIncreased).toBe(false);
    expect(result.streakBroken).toBe(false);
  });

  it("kun o‘tkazib yuborilsa — streak 1 ga qaytadi, best saqlanadi", () => {
    const result = computeNextStreak({ lastPlayedDate: "2026-12-16", currentStreak: 7, bestStreak: 9 }, "2026-12-19");
    expect(result.currentStreak).toBe(1);
    expect(result.bestStreak).toBe(9);
    expect(result.streakBroken).toBe(true);
    expect(result.streakIncreased).toBe(false);
  });

  it("effectiveStreak faqat bugun yoki kecha o‘ynagan bo‘lsa ko‘rsatadi", () => {
    expect(effectiveStreak("2026-12-19", 5, "2026-12-19")).toBe(5);
    expect(effectiveStreak("2026-12-18", 5, "2026-12-19")).toBe(5);
    expect(effectiveStreak("2026-12-17", 5, "2026-12-19")).toBe(0);
    expect(effectiveStreak(null, 5, "2026-12-19")).toBe(0);
  });
});

describe("Kunlik natija gridi va pattern", () => {
  it("to‘g‘ri/xato/javobsiz belgilarini chiqaradi", () => {
    const rounds = [
      { isCorrect: true, answered: true },
      { isCorrect: false, answered: true },
      { isCorrect: false, answered: false },
      { isCorrect: true, answered: true },
      { isCorrect: false, answered: true },
    ];
    expect(buildDailyGrid(rounds)).toBe("🟩🟥⬛🟩🟥");
    expect(buildDailyPattern(rounds)).toBe("10210");
    expect(normalizeDailyPattern("10210")).toEqual(["correct", "wrong", "empty", "correct", "wrong"]);
  });

  it("normalize noma’lum belgilarni xato deb qaraydi va 15 tadan qisqartiradi", () => {
    expect(normalizeDailyPattern("12x9")).toEqual(["correct", "empty", "wrong", "wrong"]);
    expect(normalizeDailyPattern("1".repeat(20))).toHaveLength(15);
  });
});

describe("Kunlik challenge tanlovlari determinizmi", () => {
  const pools = {
    characters: Array.from({ length: 12 }, (_, i) => ({ id: `char-${String(i).padStart(2, "0")}`, animeId: `anime-${i % 5}` })),
    openings: Array.from({ length: 6 }, (_, i) => ({ id: `open-${i}` })),
    trivia: {
      uz: Array.from({ length: 8 }, (_, i) => ({ id: `uz-q-${i}` })),
      ru: Array.from({ length: 8 }, (_, i) => ({ id: `ru-q-${i}` })),
      en: Array.from({ length: 8 }, (_, i) => ({ id: `en-q-${i}` })),
    },
  };

  it("bir xil seed — bir xil tanlov; tartib o‘zgarsa ham natija bir xil", () => {
    const seed = dailySeedForDate("2026-12-19");
    expect(seed).toHaveLength(32);
    const first = buildDailyConfig(seed, pools);
    const second = buildDailyConfig(seed, { ...pools, characters: [...pools.characters].reverse(), openings: [...pools.openings].reverse() });
    expect(first).toEqual(second);
    expect(first).not.toBeNull();
  });

  it("tarkib: 2 har xil anime qahramoni, 1 opening, 2 trivia; lokallar bo‘yicha trivia farq qiladi", () => {
    const config = buildDailyConfig(dailySeedForDate("2026-12-19"), pools);
    expect(config).not.toBeNull();
    if (!config) return;
    for (const locale of ["uz", "ru", "en"] as const) {
      const picks = config.picksByLocale[locale];
      expect(picks.map((pick) => pick.kind)).toEqual(["character", "character", "opening", "trivia", "trivia"]);
      const ids = picks.map((pick) => pick.refId);
      expect(new Set(ids).size).toBe(5);
      const animeIds = picks.slice(0, 2).map((pick) => pools.characters.find((c) => c.id === pick.refId)?.animeId);
      expect(animeIds[0]).not.toBe(animeIds[1]);
    }
    expect(config.picksByLocale.uz.slice(3).map((p) => p.refId).every((id) => id.startsWith("uz-"))).toBe(true);
    expect(config.picksByLocale.en.slice(3).map((p) => p.refId).every((id) => id.startsWith("en-"))).toBe(true);
    expect(config.picksByLocale.uz.slice(0, 3)).toEqual(config.picksByLocale.en.slice(0, 3));
  });

  it("trivia: syujet va musiqa savollari metama’lumot savollaridan ustun", () => {
    const rows = (locale: string) => [
      ...Array.from({ length: 20 }, (_, index) => ({ id: `${locale}-gen-${index}`, dedupeKey: `gen:year:${index}:${locale}` })),
      { id: `${locale}-lore`, dedupeKey: `lore:naruto:abc:${locale}` },
      { id: `${locale}-music`, dedupeKey: `music:unravel:${locale}` },
    ];
    const config = buildDailyConfig(dailySeedForDate("2026-12-19"), {
      ...pools,
      trivia: { uz: rows("uz"), ru: rows("ru"), en: rows("en") },
    });
    expect(config?.picksByLocale.uz.slice(3).map((pick) => pick.refId).sort()).toEqual(["uz-lore", "uz-music"]);
  });

  it("turli kunlar odatda turli tanlov beradi", () => {
    const a = buildDailyConfig(dailySeedForDate("2026-12-19"), pools);
    const b = buildDailyConfig(dailySeedForDate("2026-12-20"), pools);
    expect(JSON.stringify(a?.picks)).not.toBe(JSON.stringify(b?.picks));
  });

  it("kontent yetarli bo‘lmasa null qaytaradi", () => {
    expect(buildDailyConfig("seed", { ...pools, openings: [] })).toBeNull();
    expect(buildDailyConfig("seed", { ...pools, characters: pools.characters.slice(0, 1) })).toBeNull();
    expect(buildDailyConfig("seed", { ...pools, trivia: { ...pools.trivia, en: [{ id: "only" }] } })).toBeNull();
  });
});
