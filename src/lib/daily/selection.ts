import { createHash } from "node:crypto";
import { seededShuffle } from "@/lib/game/seed";
import { isHandWritten } from "@/lib/game/trivia-pool";

/**
 * Kunlik challenge tanlovlari (sof funksiyalar).
 * Tarkib: [qahramon, qahramon, opening, trivia, trivia].
 * Bir xil seed va bir xil havzalar — har doim bir xil natija (barcha foydalanuvchilar uchun).
 */

export type DailyPick = { kind: "character" | "trivia" | "opening"; refId: string };

export type DailyPools = {
  characters: Array<{ id: string; animeId: string }>;
  openings: Array<{ id: string }>;
  trivia: Record<"uz" | "ru" | "en", Array<{ id: string; dedupeKey?: string | null }>>;
};

export type DailyConfig = {
  version: 1;
  picks: DailyPick[];
  picksByLocale: Record<"uz" | "ru" | "en", DailyPick[]>;
};

export const DAILY_LOCALES = ["uz", "ru", "en"] as const;

function sortById<T extends { id: string }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function pickCharacters(
  characters: ReadonlyArray<{ id: string; animeId: string }>,
  seed: string,
): Array<{ id: string; animeId: string }> | null {
  const unique = new Map<string, { id: string; animeId: string }>();
  for (const row of sortById(characters)) {
    if (!unique.has(row.id)) unique.set(row.id, row);
  }
  const pool = [...unique.values()];
  if (pool.length < 2) return null;

  const shuffled = seededShuffle(pool, `${seed}:characters`);
  const first = shuffled[0];
  if (!first) return null;
  const second =
    shuffled.find((row) => row.animeId !== first.animeId && row.id !== first.id) ??
    shuffled.find((row) => row.id !== first.id);
  if (!second) return null;
  return [first, second];
}

function pickTwo<T extends { id: string }>(rows: readonly T[], seed: string): [T, T] | null {
  const unique = new Map<string, T>();
  for (const row of sortById(rows)) {
    if (!unique.has(row.id)) unique.set(row.id, row);
  }
  const pool = [...unique.values()];
  if (pool.length < 2) return null;
  const shuffled = seededShuffle(pool, seed);
  const first = shuffled[0];
  const second = shuffled[1];
  if (!first || !second) return null;
  return [first, second];
}

export function buildDailyConfig(seed: string, pools: DailyPools): DailyConfig | null {
  const characters = pickCharacters(pools.characters, seed);
  const [firstCharacter, secondCharacter] = characters ?? [];
  if (!firstCharacter || !secondCharacter) return null;

  const openings = sortById(pools.openings);
  if (openings.length === 0) return null;
  const opening = seededShuffle(openings, `${seed}:opening`)[0];
  if (!opening) return null;

  const triviaByLocale: Record<"uz" | "ru" | "en", Array<{ id: string }>> = {
    uz: [],
    ru: [],
    en: [],
  };
  for (const locale of DAILY_LOCALES) {
    // Syujet va musiqa savollari ustun; metama’lumot savollari faqat ular yetmaganda.
    const all = pools.trivia[locale] ?? [];
    const handWritten = all.filter((row) => isHandWritten({ dedupeKey: row.dedupeKey ?? null }));
    const picked = pickTwo(handWritten.length >= 2 ? handWritten : all, `${seed}:trivia:${locale}`);
    if (!picked) return null;
    triviaByLocale[locale] = picked;
  }

  const fixed: DailyPick[] = [
    { kind: "character", refId: firstCharacter.id },
    { kind: "character", refId: secondCharacter.id },
    { kind: "opening", refId: opening.id },
  ];

  const withLocale = (locale: "uz" | "ru" | "en"): DailyPick[] => [
    ...fixed,
    ...triviaByLocale[locale].map((q): DailyPick => ({ kind: "trivia", refId: q.id })),
  ];

  return {
    version: 1,
    picks: withLocale("uz"),
    picksByLocale: { uz: withLocale("uz"), ru: withLocale("ru"), en: withLocale("en") },
  };
}

export function dailySeedForDate(date: string): string {
  return createHash("sha256").update(`anime-quiz:daily:${date}`).digest("hex").slice(0, 32);
}
