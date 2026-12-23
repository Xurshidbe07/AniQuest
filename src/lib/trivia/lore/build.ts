import { createHash } from "node:crypto";
import {
  finalizeQuestion,
  type GenAnime,
  type LocalizedQuestion,
  type TriviaLocaleCode,
} from "../templates";
import { FRANCHISES, lorePrefix, type Franchise } from "../franchises";
import type { LoreBank } from "./types";

/** uz matnidagi oddiy apostroflarni to‘g‘ri belgilarga almashtiradi: o' → o‘, qolganlari → ’. */
export function uzText(text: string): string {
  return text.replace(/([oOgG])'/g, "$1‘").replace(/'/g, "’");
}

/** "Nom" | "lotin|ru" | "uz|ru|en" → har bir til uchun matn. */
export function localizeOption(option: string): Record<TriviaLocaleCode, string> {
  const [first = "", second, third] = option.split("|").map((part) => part.trim());
  if (second === undefined) return { uz: first, ru: first, en: first };
  if (third === undefined) return { uz: first, ru: second, en: first };
  return { uz: uzText(first), ru: second, en: third };
}

/** Savol kaliti inglizcha matndan olinadi: ro‘yxat tartibi o‘zgarsa ham kalit saqlanadi. */
function hashOf(text: string): string {
  return createHash("sha1").update(text).digest("hex").slice(0, 10);
}

export function buildLoreQuestions(
  anime: readonly GenAnime[],
  bank: LoreBank,
  franchises: readonly Franchise[] = FRANCHISES,
): LocalizedQuestion[] {
  const byRomaji = new Map(anime.map((item) => [item.titleRomaji, item]));
  const questions: LocalizedQuestion[] = [];

  for (const franchise of franchises) {
    const main = franchise.anime.map((title) => byRomaji.get(title)).find(Boolean);
    if (!main) continue; // DB’da bunday anime yo‘q — franshiza o‘tkazib yuboriladi.

    for (const [difficulty, uz, ru, en, options] of bank[franchise.key] ?? []) {
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: `${lorePrefix(franchise.key)}${hashOf(en)}`,
          category: "plot",
          difficulty,
          animeId: main.id,
          source: "curated",
          optionValues: options.map(localizeOption),
          text: {
            uz: `«${franchise.title}»: ${uzText(uz)}`,
            ru: `«${franchise.title}»: ${ru}`,
            en: `“${franchise.title}”: ${en}`,
          },
          explanation: { uz: "", ru: "", en: "" },
        }),
      );
    }
  }
  return questions;
}
