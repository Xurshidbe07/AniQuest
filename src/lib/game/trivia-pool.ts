import { GameError } from "./errors";
import { seededShuffle } from "./seed";

/**
 * Trivia savollarini tanlashning sof (DB’siz) qismi.
 * Bir xil kirish (seed, sessiya tarixi) har doim bir xil savolni beradi.
 */

export type TriviaCandidate = {
  id: string;
  difficulty: number;
  dedupeKey: string | null;
};

export type TriviaPoolOptions = {
  seed: string;
  difficulty: number;
  locale: "uz" | "ru" | "en";
  totalRounds: number;
  roundNo: number;
  animeId?: string | null;
  usedQuestionIds?: readonly string[];
  usedTemplates?: readonly string[];
};

/** dedupeKey’dan shablon turini ajratib oladi: `gen:year:<id>:uz` → `gen:year`. */
export function templateKeyOf(candidate: Pick<TriviaCandidate, "id" | "dedupeKey">): string {
  if (!candidate.dedupeKey) return `manual:${candidate.id}`;
  const parts = candidate.dedupeKey.split(":");
  if (parts[0] === "gen" && parts.length >= 2) return `gen:${parts[1]}`;
  return parts[0] || `manual:${candidate.id}`;
}

/**
 * Savol tanlash uchun nomzodlarni tartiblaydi:
 *  1. Aniq qiyinlikdagi savollar yetarli bo‘lsa — faqat shulardan; aks holda barcha savollardan.
 *  2. Sessiyada ishlatilgan savollar chiqarib tashlanadi.
 *  3. Hali ishlatilmagan shablonlar boshiga qo‘yiladi (bir xil turdagi savollar ketma-ket kelmaydi).
 *  4. Qolganlari seed bo‘yicha deterministik aralashtiriladi.
 * Qaytgan ro‘yxatda `roundNo` uchun tanlangan nomzod birinchi turadi.
 */
export function orderTriviaCandidates(
  all: readonly TriviaCandidate[],
  options: TriviaPoolOptions,
): TriviaCandidate[] {
  if (options.animeId && all.length < options.totalRounds) {
    throw new GameError("notEnoughQuestions", 409);
  }
  if (all.length === 0) throw new GameError("noQuestions", 409);

  const exact = all.filter((candidate) => candidate.difficulty === options.difficulty);
  const pool = exact.length >= options.totalRounds ? exact : [...all];
  if (pool.length === 0) throw new GameError("noQuestions", 409);

  const usedIds = new Set(options.usedQuestionIds ?? []);
  const usedTemplates = new Set(options.usedTemplates ?? []);
  const unused = pool.filter((candidate) => !usedIds.has(candidate.id));
  const available = unused.length > 0 ? unused : pool;

  const fresh = available.filter((candidate) => !usedTemplates.has(templateKeyOf(candidate)));
  const rest = available.filter((candidate) => usedTemplates.has(templateKeyOf(candidate)));

  const key = `${options.seed}:trivia:${options.locale}:${options.difficulty}:${options.animeId ?? "all"}`;
  const ordered = [
    ...seededShuffle(fresh, `${key}:fresh`),
    ...seededShuffle(rest, `${key}:rest`),
  ];
  if (ordered.length === 0) throw new GameError("noQuestions", 409);

  const start = (options.roundNo - 1) % ordered.length;
  return [...ordered.slice(start), ...ordered.slice(0, start)];
}
