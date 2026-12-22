import { prisma } from "@/lib/db/prisma";
import { normalizeSearchText } from "./normalize";

export type AnimeSuggestion = {
  id: string;
  anilistId: number;
  title: string;
  titleRomaji: string;
  titleEnglish: string | null;
  titleNative: string | null;
  coverUrl: string | null;
  year: number | null;
  popularity: number;
};

export type CharacterSuggestion = {
  id: string;
  anilistId: number;
  name: string;
  nameNative: string | null;
  popularity: number;
};

export const SEARCH_RESULT_LIMIT = 8;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

type AnimeRow = {
  id: string;
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  titleNative: string | null;
  coverUrl: string | null;
  year: number | null;
  popularity: number;
};

type CharacterRow = {
  id: string;
  anilistId: number;
  name: string;
  nameNative: string | null;
  popularity: number;
};

/**
 * Anime autocomplete: ILIKE (pg_trgm GIN indeksidan foydalanadi) + similarity.
 * Natijalar prefiks mosligi, trigram o‘xshashligi va mashhurlik bo‘yicha tartiblanadi.
 */
export async function searchAnime(rawQuery: string, limit = SEARCH_RESULT_LIMIT): Promise<AnimeSuggestion[]> {
  const q = normalizeSearchText(rawQuery);
  if (!q) return [];
  const escaped = escapeLike(q);
  const contains = `%${escaped}%`;
  const prefix = `${escaped}%`;
  const safeLimit = Math.min(Math.max(limit, 1), SEARCH_RESULT_LIMIT);

  const rows = await prisma.$queryRaw<AnimeRow[]>`
    SELECT
      a.id,
      a.anilist_id AS "anilistId",
      a.title_romaji AS "titleRomaji",
      a.title_english AS "titleEnglish",
      a.title_native AS "titleNative",
      a.cover_url AS "coverUrl",
      a.year,
      a.popularity
    FROM "anime" a
    WHERE
      lower(a.title_romaji) LIKE ${contains} ESCAPE '\\'
      OR lower(COALESCE(a.title_english, '')) LIKE ${contains} ESCAPE '\\'
      OR lower(COALESCE(a.title_native, '')) LIKE ${contains} ESCAPE '\\'
      OR EXISTS (
        SELECT 1 FROM unnest(a.synonyms) AS syn
        WHERE lower(syn) LIKE ${contains} ESCAPE '\\'
      )
      OR similarity(lower(a.title_romaji), ${q}) >= 0.25
      OR similarity(lower(COALESCE(a.title_english, '')), ${q}) >= 0.25
    ORDER BY
      (
        lower(a.title_romaji) LIKE ${prefix} ESCAPE '\\'
        OR lower(COALESCE(a.title_english, '')) LIKE ${prefix} ESCAPE '\\'
        OR EXISTS (
          SELECT 1 FROM unnest(a.synonyms) AS syn
          WHERE lower(syn) LIKE ${prefix} ESCAPE '\\'
        )
      ) DESC,
      GREATEST(
        similarity(lower(a.title_romaji), ${q}),
        similarity(lower(COALESCE(a.title_english, '')), ${q}),
        similarity(lower(COALESCE(a.title_native, '')), ${q}),
        COALESCE(
          (SELECT MAX(similarity(lower(syn), ${q})) FROM unnest(a.synonyms) AS syn),
          0
        )
      ) DESC,
      a.popularity DESC,
      a.id ASC
    LIMIT ${safeLimit}
  `;

  return rows.map((row) => ({
    id: row.id,
    anilistId: row.anilistId,
    title: row.titleEnglish || row.titleRomaji,
    titleRomaji: row.titleRomaji,
    titleEnglish: row.titleEnglish,
    titleNative: row.titleNative,
    coverUrl: row.coverUrl,
    year: row.year,
    popularity: row.popularity,
  }));
}

/** Qahramon autocomplete: to‘liq ism, native va alt nomlar bo‘yicha qidiradi. */
export async function searchCharacters(
  rawQuery: string,
  limit = SEARCH_RESULT_LIMIT,
): Promise<CharacterSuggestion[]> {
  const q = normalizeSearchText(rawQuery);
  if (!q) return [];
  const escaped = escapeLike(q);
  const contains = `%${escaped}%`;
  const prefix = `${escaped}%`;
  const safeLimit = Math.min(Math.max(limit, 1), SEARCH_RESULT_LIMIT);

  const rows = await prisma.$queryRaw<CharacterRow[]>`
    SELECT
      c.id,
      c.anilist_id AS "anilistId",
      c.name_full AS name,
      c.name_native AS "nameNative",
      c.popularity
    FROM "characters" c
    WHERE
      lower(c.name_full) LIKE ${contains} ESCAPE '\\'
      OR lower(COALESCE(c.name_native, '')) LIKE ${contains} ESCAPE '\\'
      OR EXISTS (
        SELECT 1 FROM unnest(c.alt_names) AS alt
        WHERE lower(alt) LIKE ${contains} ESCAPE '\\'
      )
      OR similarity(lower(c.name_full), ${q}) >= 0.25
    ORDER BY
      (
        lower(c.name_full) LIKE ${prefix} ESCAPE '\\'
        OR EXISTS (
          SELECT 1 FROM unnest(c.alt_names) AS alt
          WHERE lower(alt) LIKE ${prefix} ESCAPE '\\'
        )
      ) DESC,
      GREATEST(
        similarity(lower(c.name_full), ${q}),
        COALESCE(
          (SELECT MAX(similarity(lower(alt), ${q})) FROM unnest(c.alt_names) AS alt),
          0
        )
      ) DESC,
      c.popularity DESC,
      c.id ASC
    LIMIT ${safeLimit}
  `;

  return rows.map((row) => ({
    id: row.id,
    anilistId: row.anilistId,
    name: row.name,
    nameNative: row.nameNative,
    popularity: row.popularity,
  }));
}
