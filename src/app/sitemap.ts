import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

const PATHS: Array<{ path: string; changeFrequency: "daily" | "weekly" | "monthly"; priority: number }> = [
  { path: "", changeFrequency: "daily", priority: 1 },
  { path: "/play/character", changeFrequency: "weekly", priority: 0.9 },
  { path: "/play/trivia", changeFrequency: "weekly", priority: 0.9 },
  { path: "/play/opening", changeFrequency: "weekly", priority: 0.8 },
  { path: "/daily", changeFrequency: "daily", priority: 0.9 },
  { path: "/leaderboard", changeFrequency: "daily", priority: 0.8 },
  { path: "/privacy", changeFrequency: "monthly", priority: 0.3 },
  { path: "/terms", changeFrequency: "monthly", priority: 0.3 },
];

function localizedUrl(locale: string, path: string): string {
  if (locale === routing.defaultLocale) return `${BASE_URL}${path || "/"}`;
  return `${BASE_URL}/${locale}${path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return PATHS.flatMap((entry) =>
    routing.locales.map((locale) => ({
      url: localizedUrl(locale, entry.path),
      lastModified: now,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((alt) => [alt, localizedUrl(alt, entry.path)]),
        ),
      },
    })),
  );
}
