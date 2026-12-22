/**
 * Vaqt zonasi yordamchilari — kunlik challenge va reyting davrlari uchun.
 * Asia/Tashkent = UTC+5 (yozgi vaqtga o‘tilmaydi).
 */

export const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Berilgan oniy uchun Toshkent kalendar sanasi: YYYY-MM-DD. */
export function tashkentDateString(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === (month ?? 1) - 1 &&
    date.getUTCDate() === day
  );
}

/** YYYY-MM-DD sanaga kunlarni qo‘shadi (manfiy ham bo‘lishi mumkin). */
export function addDaysToDateString(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const base = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  const next = new Date(base + days * DAY_MS);
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

/** Toshkent kunining UTC oralig‘i: [start, end). */
export function tashkentDayRangeUtc(date: string): { start: Date; end: Date } {
  const [year, month, day] = date.split("-").map(Number);
  const start = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1) - TASHKENT_OFFSET_MS);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

function datePartsToUtcDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
}

/** ISO hafta raqami (dushanba — haftaning birinchi kuni). */
export function isoWeekKey(date: string): string {
  const target = datePartsToUtcDate(date);
  const dayNumber = target.getUTCDay() || 7; // Dushanba = 1 ... Yakshanba = 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const isoYear = target.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const week = Math.ceil(((target.getTime() - yearStart) / DAY_MS + 1) / 7);
  return `${isoYear}-W${pad2(week)}`;
}

/** Dushanba kuni boshlanadigan hafta (Toshkent bo‘yicha). */
export function tashkentWeekRangeUtc(now: Date = new Date()): {
  key: string;
  startDate: string;
  endDate: string;
  start: Date;
  end: Date;
} {
  const today = tashkentDateString(now);
  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay() || 7; // 1..7 (Dush..Yaksh)
  const startDate = addDaysToDateString(today, 1 - weekday);
  const endDate = addDaysToDateString(startDate, 7);
  const start = tashkentDayRangeUtc(startDate).start;
  return { key: isoWeekKey(today), startDate, endDate, start, end: tashkentDayRangeUtc(endDate).start };
}

export function tashkentWeekKey(now: Date = new Date()): string {
  return isoWeekKey(tashkentDateString(now));
}

/** `Date` (UTC yarim tun saqlangan @db.Date) ni YYYY-MM-DD ga aylantiradi. */
export function dateColumnToString(value: Date | null | undefined): string | null {
  if (!value) return null;
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString().slice(0, 10);
}

/** Ertangi 00:00 (Toshkent) oniyigacha qolgan millisekundlar. */
export function msUntilNextTashkentMidnight(now: Date = new Date()): number {
  const today = tashkentDateString(now);
  const { end } = tashkentDayRangeUtc(today);
  return Math.max(0, end.getTime() - now.getTime());
}
