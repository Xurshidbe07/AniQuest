/**
 * AniList GraphQL API klienti (spec 3-bo‘lim).
 * Kalit talab qilmaydi. Rate limitga rioya qiladi va 429/5xx da qayta urinadi.
 */

export const ANILIST_ENDPOINT = "https://graphql.anilist.co";

export const ANILIST_PAGE_QUERY = `
query PopularAnimePage($page: Int!, $perPage: Int!, $charactersPerAnime: Int!) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage currentPage lastPage }
    media(type: ANIME, sort: [POPULARITY_DESC], isAdult: false) {
      id
      title { romaji english native }
      synonyms
      coverImage { extraLarge large }
      popularity
      seasonYear
      genres
      format
      episodes
      description(asHtml: false)
      studios(isMain: true) { nodes { name } }
      characters(page: 1, perPage: $charactersPerAnime, sort: [ROLE, RELEVANCE, ID]) {
        edges {
          role
          node {
            id
            name { full native alternative }
            image { large }
            favourites
          }
        }
      }
    }
  }
}`;

export type AniListTitle = {
  romaji: string | null;
  english: string | null;
  native: string | null;
};

export type AniListCharacterNode = {
  id: number;
  name: {
    full: string | null;
    native: string | null;
    alternative: string[] | null;
  };
  image: { large: string | null } | null;
  favourites: number | null;
};

export type AniListMedia = {
  id: number;
  title: AniListTitle;
  synonyms: string[] | null;
  coverImage: { extraLarge: string | null; large: string | null } | null;
  popularity: number | null;
  seasonYear: number | null;
  genres: string[] | null;
  format: string | null;
  episodes: number | null;
  description: string | null;
  studios: { nodes: Array<{ name: string }> } | null;
  characters: {
    edges: Array<{ role: string | null; node: AniListCharacterNode }> | null;
  } | null;
};

export type AniListPageResponse = {
  Page: {
    pageInfo: { hasNextPage: boolean; currentPage: number; lastPage: number };
    media: AniListMedia[];
  };
};

export type NormalizedAnime = {
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  titleNative: string | null;
  synonyms: string[];
  coverUrl: string | null;
  popularity: number;
  year: number | null;
  genres: string[];
  studio: string | null;
  format: string | null;
  episodes: number | null;
  description: string | null;
};

export type NormalizedCharacter = {
  anilistId: number;
  animeAnilistId: number;
  nameFull: string;
  nameNative: string | null;
  altNames: string[];
  imageUrl: string;
  popularity: number;
  role: string | null;
  animePopularity: number;
};

export type NormalizedPage = {
  pageInfo: AniListPageResponse["Page"]["pageInfo"];
  anime: Array<{ anime: NormalizedAnime; characters: NormalizedCharacter[] }>;
};

/** HTML teglar va ortiqcha bo‘shliqlarni tozalaydi. */
export function cleanDescription(value: string | null): string | null {
  if (!value) return null;
  const text = value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.length > 0 ? text.slice(0, 1500) : null;
}

export function uniqueStrings(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const value = raw?.trim().replace(/\s+/g, " ");
    if (!value) continue;
    const key = value.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

export function normalizeMedia(media: AniListMedia): {
  anime: NormalizedAnime;
  characters: NormalizedCharacter[];
} {
  const titleRomaji = media.title.romaji?.trim() || media.title.english?.trim() || `Anime #${media.id}`;
  const popularity = media.popularity ?? 0;
  const studio = media.studios?.nodes?.[0]?.name?.trim() || null;

  const anime: NormalizedAnime = {
    anilistId: media.id,
    titleRomaji,
    titleEnglish: media.title.english?.trim() || null,
    titleNative: media.title.native?.trim() || null,
    synonyms: uniqueStrings([...(media.synonyms ?? []), media.title.english, media.title.native]),
    coverUrl: media.coverImage?.extraLarge ?? media.coverImage?.large ?? null,
    popularity,
    year: media.seasonYear ?? null,
    genres: uniqueStrings(media.genres ?? []),
    studio,
    format: media.format ?? null,
    episodes: media.episodes ?? null,
    description: cleanDescription(media.description),
  };

  const seenCharacters = new Set<number>();
  const characters: NormalizedCharacter[] = [];
  for (const edge of media.characters?.edges ?? []) {
    const node = edge.node;
    if (!node?.id || seenCharacters.has(node.id)) continue;
    if (!node.image?.large) continue;
    const nameFull = node.name.full?.trim() || node.name.native?.trim();
    if (!nameFull) continue;
    seenCharacters.add(node.id);
    characters.push({
      anilistId: node.id,
      animeAnilistId: media.id,
      nameFull,
      nameNative: node.name.native?.trim() || null,
      altNames: uniqueStrings([
        ...(node.name.alternative ?? []),
        node.name.native,
        node.name.full,
        formatNameWithoutDiacritics(nameFull) !== nameFull ? formatNameWithoutDiacritics(nameFull) : null,
      ]),
      imageUrl: node.image.large,
      popularity: node.favourites ?? 0,
      role: edge.role ?? null,
      animePopularity: popularity,
    });
  }

  return { anime, characters };
}

/** Diakritikani olib tashlaydigan yengil normalizatsiya (alt nom sifatida saqlash uchun). */
export function formatNameWithoutDiacritics(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function normalizePage(data: AniListPageResponse): NormalizedPage {
  return {
    pageInfo: data.Page.pageInfo,
    anime: data.Page.media.map((media) => normalizeMedia(media)),
  };
}

/**
 * Mashhurlik reytingidan qiyinlik darajasini hisoblaydi (1–5).
 * rank <= 200 -> 1 (oson), 201–500 -> 2, 501–1000 -> 3, 1001–2500 -> 4, qolganlar -> 5.
 * Spec: top 200 qahramonlar oson, 200–1000 o‘rta, undan keyingilar qiyin.
 */
export function difficultyFromRank(rank: number): number {
  if (rank <= 200) return 1;
  if (rank <= 500) return 2;
  if (rank <= 1000) return 3;
  if (rank <= 2500) return 4;
  return 5;
}

/**
 * Barcha qahramonlarga mashhurlik reytingi bo‘yicha qiyinlik beradi.
 * Teng mashhurlikda anime mashhurligi va anilistId hal qiluvchi bo‘ladi.
 */
export function assignCharacterDifficulties(
  characters: Array<{ anilistId: number; popularity: number; animePopularity: number }>,
): Map<number, number> {
  const sorted = [...characters].sort(
    (a, b) =>
      b.popularity - a.popularity ||
      b.animePopularity - a.animePopularity ||
      a.anilistId - b.anilistId,
  );
  const result = new Map<number, number>();
  sorted.forEach((character, index) => {
    result.set(character.anilistId, difficultyFromRank(index + 1));
  });
  return result;
}

export class AniListError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "AniListError";
  }
}

export type FetchAniListOptions = {
  page: number;
  perPage?: number;
  charactersPerAnime?: number;
  fetchImpl?: typeof fetch;
  maxRetries?: number;
  onRetry?: (info: { attempt: number; waitMs: number; reason: string }) => void;
  sleepImpl?: (ms: number) => Promise<void>;
};

function defaultSleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Bitta sahifani AniList’dan oladi; 429 va 5xx da exponential backoff bilan qayta urinadi. */
export async function fetchAnimePage(options: FetchAniListOptions): Promise<NormalizedPage> {
  const {
    page,
    perPage = 50,
    charactersPerAnime = 8,
    fetchImpl = fetch,
    maxRetries = 6,
    onRetry,
    sleepImpl = defaultSleep,
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetchImpl(ANILIST_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "AnimeQuiz/1.0 (educational quiz project)",
        },
        body: JSON.stringify({
          query: ANILIST_PAGE_QUERY,
          variables: { page, perPage, charactersPerAnime },
        }),
        signal: AbortSignal.timeout(45_000),
      });

      if (response.status === 429 || response.status >= 500) {
        const retryAfterHeader = response.headers.get("retry-after");
        const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
        const waitMs = Number.isFinite(retryAfterSec)
          ? Math.max(1, retryAfterSec) * 1000
          : Math.min(90_000, attempt * 8_000);
        lastError = new AniListError(`AniList HTTP ${response.status}`, response.status);
        if (attempt === maxRetries) break;
        onRetry?.({ attempt, waitMs, reason: `HTTP ${response.status}` });
        await sleepImpl(waitMs);
        continue;
      }

      if (!response.ok) {
        throw new AniListError(`AniList HTTP ${response.status}`, response.status);
      }

      const json = (await response.json()) as {
        data?: AniListPageResponse;
        errors?: Array<{ message?: string }>;
      };

      if (json.errors?.length || !json.data?.Page) {
        const message = json.errors?.map((error) => error.message).join("; ") || "Bo‘sh javob";
        lastError = new AniListError(`AniList GraphQL xatosi: ${message}`);
        if (attempt === maxRetries) break;
        const waitMs = Math.min(30_000, attempt * 4_000);
        onRetry?.({ attempt, waitMs, reason: message });
        await sleepImpl(waitMs);
        continue;
      }

      return normalizePage(json.data);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt === maxRetries) break;
      const waitMs = Math.min(30_000, attempt * 4_000);
      onRetry?.({ attempt, waitMs, reason: lastError.message });
      await sleepImpl(waitMs);
    }
  }

  throw lastError ?? new AniListError("AniList’dan ma’lumot olib bo‘lmadi");
}
