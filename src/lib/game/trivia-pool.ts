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

/**
 * dedupeKey’dan shablon turini ajratib oladi: `gen:year:<id>:uz` → `gen:year`.
 * Syujet savollarida franshiza kaliti olinadi (`lore:naruto`), shunda aralash
 * o‘yinda bir xil anime ketma-ket tushmaydi.
 */
export function templateKeyOf(candidate: Pick<TriviaCandidate, "id" | "dedupeKey">): string {
  if (!candidate.dedupeKey) return `manual:${candidate.id}`;
  const parts = candidate.dedupeKey.split(":");
  if ((parts[0] === "gen" || parts[0] === "lore") && parts.length >= 2) {
    return `${parts[0]}:${parts[1]}`;
  }
  return parts[0] || `manual:${candidate.id}`;
}

/**
 * Javobi anime nomining o‘zi bo‘lgan savollar (“X qaysi animedan?”).
 * Anime tanlab o‘ynalganda ular javobni aytib qo‘yadi.
 */
export const ANSWER_IS_ANIME_PREFIXES = ["gen:character-anime:", "music:"] as const;

/**
 * Qo‘lda yozilgan (syujet, musiqa, admin) savol — metama’lumotdan yasalgan emas.
 * `ai:` qoralamalari ham metama’lumot savollari, tasdiqlangandan keyin ham.
 */
export function isHandWritten(candidate: Pick<TriviaCandidate, "dedupeKey">): boolean {
  return !/^(gen|ai):/.test(candidate.dedupeKey ?? "");
}

/**
 * Savol tanlash uchun nomzodlarni tartiblaydi:
 *  1. Qo‘lda yozilgan savollar oldinda; qiyinligi tanlanganga yaqinlari birinchi.
 *  2. Avtomatik (metama’lumot) savollar faqat to‘ldiruvchi: aniq qiyinlikdagilari
 *     yetarli bo‘lsa — faqat shular, aks holda hammasi.
 *  3. Sessiyada ishlatilgan savollar chiqarib tashlanadi.
 *  4. Har bir daraja ichida hali uchramagan shablon (yoki franshiza) oldinda,
 *     qolganlari seed bo‘yicha deterministik aralashtiriladi.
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

  const handWritten = all.filter(isHandWritten);
  const generated = all.filter((candidate) => !isHandWritten(candidate));
  const exact = generated.filter((candidate) => candidate.difficulty === options.difficulty);
  const pool = [...handWritten, ...(exact.length >= options.totalRounds ? exact : generated)];

  const usedIds = new Set(options.usedQuestionIds ?? []);
  const usedTemplates = new Set(options.usedTemplates ?? []);
  const unused = pool.filter((candidate) => !usedIds.has(candidate.id));
  const available = unused.length > 0 ? unused : pool;

  /** Kichikroq qiymat — oldinroq. */
  const rankOf = (candidate: TriviaCandidate) => {
    const seen = usedTemplates.has(templateKeyOf(candidate)) ? 1 : 0;
    if (!isHandWritten(candidate)) return 100 + seen;
    return Math.abs(candidate.difficulty - options.difficulty) * 2 + seen;
  };

  const key = `${options.seed}:trivia:${options.locale}:${options.difficulty}:${options.animeId ?? "all"}`;
  const ordered = seededShuffle(available, key).sort((a, b) => rankOf(a) - rankOf(b));

  // Aylantirish faqat eng ustun guruh ichida: pastroq darajaga o‘tib ketmaydi.
  const first = ordered[0];
  if (!first) throw new GameError("noQuestions", 409);
  const topSize = ordered.filter((candidate) => rankOf(candidate) === rankOf(first)).length;
  const start = (options.roundNo - 1) % topSize;
  return [...ordered.slice(start, topSize), ...ordered.slice(0, start), ...ordered.slice(topSize)];
}
