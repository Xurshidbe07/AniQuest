/**
 * Deterministik PRNG (mulberry32 + cyrb128) — kunlik challenge va
 * sessiya ichidagi tanlovlarni seed orqali qayta tiklash uchun.
 */

export type SeededRng = () => number;

export function hashSeed(seed: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

export function createRng(seed: string): SeededRng {
  const [a, b] = hashSeed(seed);
  let state = (a ^ Math.imul(b, 0x9e3779b1)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates, seed bilan deterministik. Yangi massiv qaytaradi. */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const rng = createRng(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/** Seed bo‘yicha deterministik element tanlash. */
export function seededPick<T>(items: readonly T[], seed: string, index = 0): T | undefined {
  if (items.length === 0) return undefined;
  const shuffled = seededShuffle(items, seed);
  return shuffled[((index % shuffled.length) + shuffled.length) % shuffled.length];
}

/** Toshkent (UTC+5) bo‘yicha YYYY-MM-DD sana. */
export function tashkentDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Oldingi kalendar kuni (YYYY-MM-DD). */
export function previousDateString(dateString: string): string {
  const [year, month, day] = dateString.split("-").map((value) => Number.parseInt(value, 10));
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** Toshkentda keyingi yarim tunigacha qolgan ms. */
export function msUntilNextTashkentMidnight(now: Date = new Date()): number {
  const date = tashkentDateString(now);
  const [year, month, day] = date.split("-").map((value) => Number.parseInt(value, 10));
  // Toshkent UTC+5, DST yo‘q: 00:00 Toshkent = oldingi kun 19:00 UTC.
  const nextMidnightUtc = Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + 1, 0, 0, 0) - 5 * 60 * 60 * 1000;
  return Math.max(0, nextMidnightUtc - now.getTime());
}

const PROGRESSIVE_PREFIX = "prog:";

/** Aralash (osonidan qiyiniga) rejim uchun seed ni belgilaydi. */
export function encodeProgressiveSeed(rawSeed: string, progressive?: boolean): string {
  if (!progressive) return rawSeed;
  return rawSeed.startsWith(PROGRESSIVE_PREFIX) ? rawSeed : `${PROGRESSIVE_PREFIX}${rawSeed}`;
}

export function isProgressiveSeed(seed: string): boolean {
  return seed.startsWith(PROGRESSIVE_PREFIX);
}

/**
 * Aralash rejimda raund raqamiga qarab qiyinlikni oshirib boradi:
 * 1-uchdan bir qism -> 1 (Oson), 2-qism -> 3 (O‘rta), oxirgi qism -> 5 (Qiyin).
 */
export function progressiveDifficultyForRound(roundNo: number, totalRounds: number): 1 | 3 | 5 {
  const total = Math.max(1, totalRounds);
  const firstCutoff = Math.ceil(total / 3);
  const secondCutoff = Math.ceil((total * 2) / 3);
  if (roundNo <= firstCutoff) return 1;
  if (roundNo <= secondCutoff) return 3;
  return 5;
}
