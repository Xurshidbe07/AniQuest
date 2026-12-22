/**
 * Matnli javoblarni tekshirish (spec 6.2).
 *
 * 1) Normalizatsiya: NFKD + diakritika olib tashlash, kichik harf, tinish
 *    belgilarini bo‘shliqqa aylantirish, apostroflarni olib tashlash.
 * 2) Aniq moslik: to‘liq nom, bo‘shliqsiz shakl, so‘z tartibidan qat’i nazar.
 * 3) Fuzzy moslik: pg_trgm uslubidagi trigram Jaccard >= 0.85 YOKI
 *    (kamida 5 belgili nomlar uchun) tahrir masofasi <= 1 (yoki >=10 belgida <= 2).
 *
 * Server tomonda qo‘shimcha ravishda PostgreSQL pg_trgm `similarity()` ham
 * tekshiriladi (verify-with-pg.ts).
 */

export const TRGM_THRESHOLD = 0.85;

const APOSTROPHES = /['’‘`´]/g;
const COMBINING_MARKS = /[\u0300-\u036f]/g;

export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(APOSTROPHES, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function compactAnswer(value: string): string {
  return normalizeAnswer(value).replace(/\s+/g, "");
}

export function sortedTokens(value: string): string {
  return normalizeAnswer(value).split(" ").filter(Boolean).sort().join(" ");
}

export function normalizeCandidateList(values: readonly (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const normalized = normalizeAnswer(value);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}

/**
 * Qahramon javoblari uchun nomlar ro‘yxati: to‘liq ism har doim qabul qilinadi;
 * alt nomlardan bir so‘zli taxalluslar (masalan "Kill", "Rubber") faqat asosiy
 * ism ham bir so‘zli bo‘lsa qo‘shiladi — false-positive larni kamaytiradi.
 */
export function buildAcceptedCharacterNames(nameFull: string, altNames: readonly string[]): string[] {
  const canonical = normalizeAnswer(nameFull);
  const canonicalWords = canonical.split(" ").filter(Boolean);
  const canonicalSingleWord = canonicalWords.length === 1;
  const accepted = [canonical];
  for (const alt of altNames) {
    // "Levi Heichou (リヴァイ兵長)" kabi alt nomlardagi izohli native qismni olib tashlaymiz.
    const cleaned = alt.replace(/\([^)]*[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af][^)]*\)/g, " ");
    const normalized = normalizeAnswer(cleaned);
    if (!normalized) continue;
    const words = normalized.split(" ").filter(Boolean);
    if (!canonicalSingleWord && words.length === 1) {
      // Bir so‘zli alt nom faqat asosiy ismning bir bo‘lagi bo‘lsa qabul qilinadi
      // (Luffy → "Luffy Monkey"), tasodifiy taxalluslar (Kill → Killua Zoldyck) emas.
      if (!canonicalWords.includes(words[0] ?? "")) continue;
    }
    if (words.length === 1 && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(normalized)) {
      if (!canonicalSingleWord) continue;
    }
    accepted.push(normalized);
  }
  return Array.from(new Set(accepted));
}

/** Anime nomlari: romaji, english, native va synonyms — barchasi qabul qilinadi. */
export function buildAcceptedAnimeNames(titles: readonly (string | null | undefined)[]): string[] {
  return normalizeCandidateList(titles);
}

export function buildTrigrams(text: string): Set<string> {
  const chars = Array.from(`  ${text} `);
  const grams = new Set<string>();
  for (let i = 0; i < chars.length - 2; i++) {
    grams.add(`${chars[i]}${chars[i + 1]}${chars[i + 2]}`);
  }
  return grams;
}

/** pg_trgm `similarity()` ning Jaccard ta’rifiga yaqin sof JS implementatsiyasi. */
export function trigramSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const first = buildTrigrams(a);
  const second = buildTrigrams(b);
  if (first.size === 0 || second.size === 0) return 0;
  let intersection = 0;
  for (const gram of first) {
    if (second.has(gram)) intersection++;
  }
  const union = first.size + second.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const previous = new Array<number>(b.length + 1);
  const current = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) previous[j] = j;

  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    const charA = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = charA === b.charCodeAt(j - 1) ? 0 : 1;
      const deletion = (previous[j] ?? 0) + 1;
      const insertion = (current[j - 1] ?? 0) + 1;
      const substitution = (previous[j - 1] ?? 0) + cost;
      current[j] = Math.min(deletion, insertion, substitution);
    }
    for (let j = 0; j <= b.length; j++) previous[j] = current[j] ?? 0;
  }
  return previous[b.length] ?? Math.max(a.length, b.length);
}

export function editSimilarity(a: string, b: string): number {
  const maxLength = Math.max(a.length, b.length);
  if (maxLength === 0) return 1;
  return 1 - levenshteinDistance(a, b) / maxLength;
}

/** Bitta nom juftligi uchun fuzzy qoidasi. Ikkala argument normallashtirilgan bo‘lishi kerak. */
export function areNamesEquivalent(normalizedInput: string, normalizedCandidate: string): boolean {
  if (!normalizedInput || !normalizedCandidate) return false;

  const inputCompact = normalizedInput.replace(/\s+/g, "");
  const candidateCompact = normalizedCandidate.replace(/\s+/g, "");

  if (normalizedInput === normalizedCandidate) return true;
  if (inputCompact === candidateCompact) return true;
  if (sortedTokens(normalizedInput) === sortedTokens(normalizedCandidate)) return true;

  const minLength = Math.min(normalizedInput.length, normalizedCandidate.length);
  if (minLength < 3) return false;

  const trigramBest = Math.max(
    trigramSimilarity(normalizedInput, normalizedCandidate),
    trigramSimilarity(inputCompact, candidateCompact),
    trigramSimilarity(sortedTokens(normalizedInput), sortedTokens(normalizedCandidate)),
  );
  if (trigramBest >= TRGM_THRESHOLD) return true;

  const compactMin = Math.min(inputCompact.length, candidateCompact.length);
  const compactMax = Math.max(inputCompact.length, candidateCompact.length);
  if (compactMin >= 5) {
    const distance = levenshteinDistance(inputCompact, candidateCompact);
    if (distance <= 1) return true;
    if (compactMax >= 10 && distance <= 2 && 1 - distance / compactMax >= TRGM_THRESHOLD) return true;
  }

  return false;
}

export type AcceptedAnswerMatch = {
  matched: boolean;
  candidate: string | null;
  score: number;
};

/** Foydalanuvchi javobini qabul qilingan nomlar ro‘yxati bilan solishtiradi. */
export function matchAcceptedAnswer(
  rawInput: string,
  acceptedCandidates: readonly string[],
): AcceptedAnswerMatch {
  const input = normalizeAnswer(rawInput);
  if (!input) return { matched: false, candidate: null, score: 0 };

  let bestCandidate: string | null = null;
  let bestScore = 0;
  for (const candidate of acceptedCandidates) {
    const normalized = normalizeAnswer(candidate);
    if (!normalized) continue;
    const isMatch = areNamesEquivalent(input, normalized);
    const score = isMatch
      ? 1
      : Math.max(
          trigramSimilarity(input, normalized),
          trigramSimilarity(input.replace(/\s+/g, ""), normalized.replace(/\s+/g, "")),
        );
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = normalized;
    }
    if (isMatch) {
      return { matched: true, candidate: normalized, score: Math.max(score, 1) };
    }
  }
  return { matched: false, candidate: bestCandidate, score: bestScore };
}

export function verifyAnswer(rawInput: string, acceptedCandidates: readonly string[]): boolean {
  return matchAcceptedAnswer(rawInput, acceptedCandidates).matched;
}

/** Opening bonus savoli uchun qo‘shiq nomini tekshirish (asosiy balga ta’sir qilmaydi). */
export function verifyBonusSong(rawInput: string, songTitle: string | null | undefined): boolean {
  if (!songTitle) return false;
  const input = normalizeAnswer(rawInput);
  const candidate = normalizeAnswer(songTitle);
  if (!input || !candidate) return false;
  if (input === candidate || input.includes(candidate) || candidate.includes(input)) {
    return input.length >= Math.min(4, candidate.length);
  }
  return matchAcceptedAnswer(rawInput, [candidate]).matched;
}
