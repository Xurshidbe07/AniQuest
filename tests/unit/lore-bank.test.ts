import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_ROUNDS } from "@/lib/game/types";
import { FRANCHISES, findFranchise, lorePrefix } from "@/lib/trivia/franchises";
import { buildLoreQuestions, LORE_BANK } from "@/lib/trivia/lore";
import { localizeOption, uzText } from "@/lib/trivia/lore/build";

const dataset = JSON.parse(readFileSync(resolve("data/anime.json"), "utf8")) as {
  items: { titleRomaji: string }[];
};
const titles = new Set(dataset.items.map((item) => item.titleRomaji));

const anime = [...titles].map((titleRomaji, index) => ({
  id: `anime-${index}`,
  titleRomaji,
  titleEnglish: null,
  year: null,
  studio: null,
  genres: [],
  format: null,
  episodes: null,
  popularity: 0,
}));

describe("lore savollar banki", () => {
  it("har bir franshizada eng uzun o‘yinga yetadigan savol bor", () => {
    for (const franchise of FRANCHISES) {
      expect(LORE_BANK[franchise.key]?.length ?? 0, franchise.key).toBeGreaterThanOrEqual(MAX_ROUNDS);
    }
    expect(Object.keys(LORE_BANK).sort()).toEqual(FRANCHISES.map((f) => f.key).sort());
  });

  it("franshizadagi anime nomlari datasetdagi nomlar bilan bir xil", () => {
    for (const franchise of FRANCHISES) {
      expect(titles.has(franchise.anime[0]!), franchise.anime[0]).toBe(true);
      for (const title of franchise.anime) {
        expect(findFranchise(title)?.key).toBe(franchise.key);
      }
    }
  });

  it("har bir savolda 4 xil variant va to‘liq matn bor", () => {
    for (const [key, questions] of Object.entries(LORE_BANK)) {
      for (const [difficulty, uz, ru, en, options] of questions) {
        const label = `${key}: ${en}`;
        expect([1, 2, 3, 4, 5], label).toContain(difficulty);
        for (const text of [uz, ru, en]) {
          expect(text.trim().length, label).toBeGreaterThanOrEqual(8);
          expect(text.length, label).toBeLessThanOrEqual(400);
        }
        expect(options.length, label).toBe(4);
        const localized = options.map(localizeOption);
        for (const locale of ["uz", "ru", "en"] as const) {
          const values = localized.map((option) => option[locale].toLowerCase());
          expect(values.every(Boolean), label).toBe(true);
          expect(new Set(values).size, `${label} (${locale})`).toBe(4);
        }
      }
    }
  });

  it("savollar takrorlanmaydi va kalitlari noyob", () => {
    const questions = buildLoreQuestions(anime, LORE_BANK);
    const total = Object.values(LORE_BANK).reduce((sum, list) => sum + list.length, 0);
    expect(questions.length).toBe(total);
    expect(new Set(questions.map((q) => q.dedupeKeyBase)).size).toBe(total);
    for (const locale of ["uz", "ru", "en"] as const) {
      const texts = questions.map((q) => q.text[locale]);
      expect(new Set(texts).size, locale).toBe(total);
    }
  });

  it("savolga anime nomi, to‘g‘ri javobga bank dagi birinchi variant beriladi", () => {
    const [question] = buildLoreQuestions(anime, {
      "tokyo-ghoul": [[1, "Savol matni?", "Вопрос текст?", "Question text?", ["A", "B", "C", "D"]]],
    });
    expect(question!.category).toBe("plot");
    expect(question!.dedupeKeyBase.startsWith(lorePrefix("tokyo-ghoul"))).toBe(true);
    expect(question!.text.uz).toBe("«Tokyo Ghoul»: Savol matni?");
    expect(question!.options.en[question!.correctIndex]).toBe("A");
    expect(question!.animeId).toBe(anime.find((a) => a.titleRomaji === "Tokyo Ghoul")!.id);
  });

  it("o‘zbekcha apostroflar to‘g‘ri belgilarga almashtiriladi", () => {
    expect(uzText("O'yin ma'no g'oya sun'iy")).toBe("O‘yin ma’no g‘oya sun’iy");
    expect(localizeOption("Kon|Кон")).toEqual({ uz: "Kon", ru: "Кон", en: "Kon" });
    expect(localizeOption("Olma|Яблоко|Apple")).toEqual({ uz: "Olma", ru: "Яблоко", en: "Apple" });
  });
});
