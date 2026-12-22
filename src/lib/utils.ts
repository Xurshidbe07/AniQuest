import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number, locale = "uz") {
  return new Intl.NumberFormat(locale).format(value);
}

const LONG_MONTHS: Record<string, readonly string[]> = {
  uz: [
    "yanvar",
    "fevral",
    "mart",
    "aprel",
    "may",
    "iyun",
    "iyul",
    "avgust",
    "sentyabr",
    "oktyabr",
    "noyabr",
    "dekabr",
  ],
  ru: [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

/**
 * `YYYY-MM-DD` sanani server va brauzerda bir xil ko‘rinishda formatlaydi.
 * Intl oy nomlariga tayanmaydi: Node (to‘liq ICU) va brauzer (kichik ICU)
 * o‘zbekcha oy nomlarini turlicha qaytarib hydration mismatch keltirib chiqargan edi.
 */
export function formatLongDate(isoDate: string, locale = "uz") {
  const months = LONG_MONTHS[locale] ?? LONG_MONTHS.uz ?? [];
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return formatLongDateParts(
      date.getUTCDate(),
      months[date.getUTCMonth()] ?? "",
      date.getUTCFullYear(),
      locale,
    );
  }
  const year = Number(match[1]);
  const monthIndex = Math.min(11, Math.max(0, Number(match[2]) - 1));
  const day = Number(match[3]);
  return formatLongDateParts(day, months[monthIndex] ?? "", year, locale);
}

function formatLongDateParts(day: number, month: string, year: number, locale: string) {
  if (locale === "en") return `${month} ${day}, ${year}`;
  if (locale === "ru") return `${day} ${month} ${year}`;
  return `${day}-${month}, ${year}`;
}

export function formatDate(value: Date | string, locale = "uz") {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
