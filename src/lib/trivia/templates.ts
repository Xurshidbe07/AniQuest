/**
 * AniList metama’lumotlari asosida deterministik trivia savollarini yaratuvchi
 * shablonlar. Bir xil kirish ma’lumotlari har doim bir xil savollarni beradi
 * (seededShuffle orqali), shuning uchun seed skriptini qayta ishga tushirish
 * dublikat yaratmaydi.
 *
 * Har bir savol uch tilda (uz/ru/en) bir vaqtda yaratiladi va variantlar
 * tartibi barcha tillarda bir xil bo‘ladi.
 */
import { seededShuffle } from "../game/seed";
import { ANSWER_IS_ANIME_PREFIXES } from "../game/trivia-pool";
import { ALLOWED_ROUNDS } from "../game/types";
import type { CuratedPlot, CuratedSong } from "./curated";
import { findFranchise } from "./franchises";

export const TRIVIA_LOCALES = ["uz", "ru", "en"] as const;
export type TriviaLocaleCode = (typeof TRIVIA_LOCALES)[number];

export type TriviaCategory =
  | "general"
  | "characters"
  | "studios"
  | "music"
  | "plot"
  | "classics";

export type GenAnime = {
  id: string;
  titleRomaji: string;
  titleEnglish: string | null;
  year: number | null;
  studio: string | null;
  genres: string[];
  format: string | null;
  episodes: number | null;
  popularity: number;
};

export type GenCharacter = {
  id: string;
  nameFull: string;
  animeId: string;
  popularity: number;
};

export type LocalizedQuestion = {
  /** Til qo‘shilmasidan oldingi kalit: `${dedupeKeyBase}:${locale}` — DB dedupeKey. */
  dedupeKeyBase: string;
  category: TriviaCategory;
  difficulty: number;
  animeId: string | null;
  source: "generator" | "curated";
  correctIndex: number;
  text: Record<TriviaLocaleCode, string>;
  explanation: Record<TriviaLocaleCode, string>;
  options: Record<TriviaLocaleCode, [string, string, string, string]>;
};

type Box<T> = Record<TriviaLocaleCode, T>;

function perLocale<T>(fn: (locale: TriviaLocaleCode) => T): Box<T> {
  return { uz: fn("uz"), ru: fn("ru"), en: fn("en") };
}

function quoted(title: string, locale: TriviaLocaleCode): string {
  return locale === "en" ? `“${title}”` : `«${title}»`;
}

export function displayTitle(anime: Pick<GenAnime, "titleRomaji" | "titleEnglish">): string {
  const en = anime.titleEnglish?.trim();
  return en && en.length > 0 ? en : anime.titleRomaji;
}

/** Har bir shablon ichida qiyinlik mashhurlik tartibida 5 darajaga teng taqsimlanadi. */
function difficultyAt(index: number, length: number): number {
  return Math.min(5, 1 + Math.floor((index * 5) / Math.max(1, length)));
}

function uniq<T>(items: T[]): T[] {
  return [...new Set(items)];
}

const ALL_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Supernatural",
  "Mystery",
  "Psychological",
  "Thriller",
  "Horror",
  "Sports",
  "Mecha",
  "Music",
];

const FORMAT_LABELS: Record<string, Box<string>> = {
  TV: { uz: "TV serial", ru: "ТВ-сериал", en: "TV series" },
  MOVIE: { uz: "Badiiy film", ru: "Полнометражный фильм", en: "Feature film" },
  OVA: { uz: "OVA", ru: "OVA", en: "OVA" },
  ONA: { uz: "ONA", ru: "ONA", en: "ONA" },
  SPECIAL: { uz: "Maxsus epizod", ru: "Спешл", en: "Special" },
  TV_SHORT: { uz: "Qisqa metrajli TV serial", ru: "Короткометражный ТВ-сериал", en: "TV short" },
};

function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

function decadeLabel(decade: number): Box<string> {
  return {
    uz: `${decade}-yillar`,
    ru: `${decade}-е годы`,
    en: `${decade}s`,
  };
}

const SONG_KIND_LABELS: Record<CuratedSong["kind"], Box<string>> = {
  opening: { uz: "opening", ru: "опенинг", en: "opening" },
  ending: { uz: "ending", ru: "эндинг", en: "ending" },
};

type QuestionDraft = {
  dedupeKeyBase: string;
  category: TriviaCategory;
  difficulty: number;
  animeId: string | null;
  source: "generator" | "curated";
  /** 0-indeks — to‘g‘ri javob. */
  optionValues: Box<string>[];
  text: Box<string>;
  explanation: Box<string>;
};

export function finalizeQuestion(draft: QuestionDraft): LocalizedQuestion {
  if (draft.optionValues.length !== 4) {
    throw new Error(`Savolda 4 variant bo‘lishi kerak: ${draft.dedupeKeyBase}`);
  }
  const order = seededShuffle(
    [0, 1, 2, 3],
    `${draft.dedupeKeyBase}:order`,
  );
  const correctIndex = order.indexOf(0);
  const options = perLocale((locale) => {
    const texts = order.map((index) => draft.optionValues[index]![locale]);
    return texts as [string, string, string, string];
  });
  return {
    dedupeKeyBase: draft.dedupeKeyBase,
    category: draft.category,
    difficulty: draft.difficulty,
    animeId: draft.animeId,
    source: draft.source,
    correctIndex,
    text: draft.text,
    explanation: draft.explanation,
    options,
  };
}

function normalizedTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Bir xil franshizaga oid variantlar (masalan, "Attack on Titan" va "Attack on Titan Season 2") chiqarib tashlanadi. */
function sameFranchise(a: string, b: string): boolean {
  const x = normalizedTitleKey(a);
  const y = normalizedTitleKey(b);
  if (!x || !y) return false;
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `);
}

function titleWords(title: string | null): string[] {
  return normalizedTitleKey(title ?? "").split(" ").filter(Boolean);
}

/**
 * Har bir anime bilan bog‘liq animelar (o‘zi ham) — bir marta hisoblanadi.
 * Ular javob variantida chiqsa, savol ikki to‘g‘ri javobli bo‘lib qoladi yoki
 * javobini o‘zi aytib qo‘yadi.
 */
function relatedIndex(all: readonly GenAnime[]): (item: GenAnime) => ReadonlySet<string> {
  const entries = all.map((item) => ({
    item,
    titles: [titleWords(item.titleRomaji), titleWords(item.titleEnglish)],
  }));
  const cache = new Map<string, Set<string>>();
  return (item) => {
    let ids = cache.get(item.id);
    if (!ids) {
      const own = [titleWords(item.titleRomaji), titleWords(item.titleEnglish)];
      ids = new Set(
        entries
          .filter((other) => relatedAnime(item, own, other.item, other.titles))
          .map((other) => other.item.id),
      );
      cache.set(item.id, ids);
    }
    return ids;
  };
}

/**
 * Bir franshizaga oidmi: ro‘yxatdagi franshiza yoki sarlavha boshidagi umumiy
 * so‘zlar (“Attack on Titan Season 3” va “Attack on Titan: Lost Girls”).
 */
function relatedAnime(a: GenAnime, aTitles: string[][], b: GenAnime, bTitles: string[][]): boolean {
  if (a.id === b.id) return true;
  const franchise = findFranchise(a.titleRomaji);
  if (franchise && franchise === findFranchise(b.titleRomaji)) return true;
  return aTitles.some((x) =>
    bTitles.some((y) => {
      let shared = 0;
      while (shared < x.length && x[shared] === y[shared]) shared++;
      return shared >= 2 || (shared === 1 && x[0]!.length >= 5);
    }),
  );
}

/** Qahramon ismidagi so‘z anime nomida ham bor (“Naruto Uzumaki” — «NARUTO»). */
function nameGivesAway(character: GenCharacter, anime: GenAnime): boolean {
  const title = new Set([...titleWords(anime.titleRomaji), ...titleWords(anime.titleEnglish)]);
  return titleWords(character.nameFull).some((word) => word.length >= 3 && title.has(word));
}

function uniqueAnimeByTitle(anime: GenAnime[], excludeTitles: string[]): GenAnime[] {
  const seen = new Set<string>();
  const out: GenAnime[] = [];
  for (const item of anime) {
    const title = displayTitle(item);
    const key = normalizedTitleKey(title);
    if (seen.has(key)) continue;
    if (excludeTitles.some((excluded) => sameFranchise(title, excluded))) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** Berilgan shartga mos, franshizasi takrorlanmaydigan animelarni deterministik tanlaydi. */
function pickDistinctAnime(
  source: readonly GenAnime[],
  options: {
    seed: string;
    count: number;
    excludeTitles?: readonly string[];
    filter?: (item: GenAnime) => boolean;
  },
): GenAnime[] {
  const excluded = options.excludeTitles ?? [];
  const seen = new Set<string>();
  const candidates: GenAnime[] = [];
  const picked: GenAnime[] = [];
  const shuffled = seededShuffle([...source], options.seed);
  for (const item of shuffled) {
    if (picked.length >= options.count) break;
    const title = displayTitle(item);
    if (excluded.some((excludedTitle) => sameFranchise(title, excludedTitle))) continue;
    if (picked.some((other) => sameFranchise(title, displayTitle(other)))) continue;
    if (options.filter && !options.filter(item)) continue;
    const key = normalizedTitleKey(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    candidates.push(item);
    picked.push(item);
  }
  return candidates;
}

/** Bir xil ismli qahramonlarni chiqarib tashlab, deterministik tanlaydi. */
function pickDistinctCharacters(
  source: readonly GenCharacter[],
  options: {
    seed: string;
    count: number;
    excludeNames?: readonly string[];
    filter?: (character: GenCharacter) => boolean;
  },
): GenCharacter[] {
  const excluded = (options.excludeNames ?? []).map((name) =>
    normalizedTitleKey(name),
  );
  const seen = new Set<string>();
  const candidates: GenCharacter[] = [];
  for (const character of source) {
    if (options.filter && !options.filter(character)) continue;
    const key = normalizedTitleKey(character.nameFull);
    if (!key || seen.has(key) || excluded.includes(key)) continue;
    seen.add(key);
    candidates.push(character);
  }
  return seededShuffle(candidates, options.seed).slice(0, options.count);
}

export type TemplateKind =
  | "year"
  | "studio"
  | "genre"
  | "genrePositive"
  | "format"
  | "episodes"
  | "decade"
  | "sameStudio"
  | "sameYear"
  | "sameFormat"
  | "moreEpisodes"
  | "earlierPremiere"
  | "laterPremiere"
  | "characterAnime"
  | "animeCharacter"
  | "animeCharacterMissing"
  | "music"
  | "openingSong"
  | "plot";

/**
 * Standart holatda barcha anime qamrab olinadi (cheklov yo‘q).
 * Testlarda yoki qisqartirilgan generatsiyada `limits` orqali kamaytirish mumkin.
 */
const UNLIMITED = 100_000;

const DEFAULT_LIMITS: Record<TemplateKind, number> = {
  year: UNLIMITED,
  studio: UNLIMITED,
  genre: UNLIMITED,
  genrePositive: UNLIMITED,
  format: UNLIMITED,
  episodes: UNLIMITED,
  decade: UNLIMITED,
  sameStudio: UNLIMITED,
  sameYear: UNLIMITED,
  sameFormat: UNLIMITED,
  moreEpisodes: UNLIMITED,
  earlierPremiere: UNLIMITED,
  laterPremiere: UNLIMITED,
  characterAnime: UNLIMITED,
  animeCharacter: UNLIMITED,
  animeCharacterMissing: UNLIMITED,
  music: UNLIMITED,
  openingSong: UNLIMITED,
  plot: UNLIMITED,
};

/** Har bir animedan qahramon savollariga kiradigan eng mashhur qahramonlar soni. */
const DEFAULT_CHARACTERS_PER_ANIME = 2;

export function generateTriviaQuestions(input: {
  anime: GenAnime[];
  characters: GenCharacter[];
  curatedSongs?: CuratedSong[];
  curatedPlots?: CuratedPlot[];
  /** Har bir shablondan olinadigan savollar soni (testlarni yengillashtirish uchun sozlanadi). */
  limits?: Partial<Record<TemplateKind, number>>;
  /** Bir animedan qahramon savollariga kiritiladigan eng mashhur qahramonlar soni. */
  charactersPerAnime?: number;
}): LocalizedQuestion[] {
  const overrides = input.limits ?? {};
  const limits: Record<TemplateKind, number> = { ...DEFAULT_LIMITS, ...overrides };
  const charactersPerAnime = Math.max(
    1,
    input.charactersPerAnime ?? DEFAULT_CHARACTERS_PER_ANIME,
  );
  const anime = [...input.anime].sort(
    (a, b) => b.popularity - a.popularity || a.id.localeCompare(b.id),
  );
  const characters = [...input.characters].sort(
    (a, b) => b.popularity - a.popularity || a.id.localeCompare(b.id),
  );
  const byId = new Map(anime.map((item) => [item.id, item]));
  const byRomaji = new Map(anime.map((item) => [item.titleRomaji, item]));

  const allYears = uniq(anime.map((a) => a.year).filter((y): y is number => typeof y === "number"));
  const allStudios = uniq(
    anime.map((a) => a.studio?.trim()).filter((s): s is string => Boolean(s)),
  );
  const allDecades = uniq(allYears.map(decadeOf));
  const allFormats = uniq(
    anime.map((a) => a.format).filter((f): f is string => Boolean(f && FORMAT_LABELS[f])),
  );
  const titleUniverse = anime.slice(0, 400);
  const relatedIds = relatedIndex(anime);

  const animeByStudio = new Map<string, GenAnime[]>();
  const animeByYear = new Map<number, GenAnime[]>();
  const animeByFormat = new Map<string, GenAnime[]>();
  for (const item of anime) {
    const studioKey = item.studio?.trim().toLowerCase();
    if (studioKey) {
      const list = animeByStudio.get(studioKey);
      if (list) list.push(item);
      else animeByStudio.set(studioKey, [item]);
    }
    if (item.year != null) {
      const list = animeByYear.get(item.year);
      if (list) list.push(item);
      else animeByYear.set(item.year, [item]);
    }
    if (item.format && FORMAT_LABELS[item.format]) {
      const list = animeByFormat.get(item.format);
      if (list) list.push(item);
      else animeByFormat.set(item.format, [item]);
    }
  }

  const charactersByAnime = new Map<string, GenCharacter[]>();
  const knownCharacters = characters.filter((character) => byId.has(character.animeId));
  for (const character of knownCharacters) {
    const list = charactersByAnime.get(character.animeId);
    if (list) list.push(character);
    else charactersByAnime.set(character.animeId, [character]);
  }

  const questions: LocalizedQuestion[] = [];

  /* ── 1. Yil ───────────────────────────────────────────────────────────── */
  {
    const pool = anime.filter((a) => a.year != null).slice(0, limits.year);
    pool.forEach((item, index) => {
      const key = `gen:year:${item.id}`;
      const title = displayTitle(item);
      const year = item.year!;
      const distractors = seededShuffle(
        allYears.filter((y) => y !== year),
        `${key}:d`,
      ).slice(0, 3);
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(index, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [year, ...distractors].map((value) =>
            perLocale(() => String(value)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animening premyerasi qaysi yilda bo‘lgan?`
              : locale === "ru"
                ? `В каком году состоялась премьера аниме ${quoted(title, locale)}?`
                : `In which year did the anime ${quoted(title, locale)} premiere?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} ${year}-yilda chiqqan.`
              : locale === "ru"
                ? `${quoted(title, locale)} вышло в ${year} году.`
                : `${quoted(title, locale)} premiered in ${year}.`,
          ),
        }),
      );
    });
  }

  /* ── 2. Studiya ───────────────────────────────────────────────────────── */
  {
    const pool = anime.filter((a) => a.studio && a.studio.trim().length > 0).slice(0, limits.studio);
    pool.forEach((item, index) => {
      const key = `gen:studio:${item.id}`;
      const title = displayTitle(item);
      const studio = item.studio!.trim();
      const distractors = seededShuffle(
        allStudios.filter((s) => s.toLowerCase() !== studio.toLowerCase()),
        `${key}:d`,
      ).slice(0, 3);
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "studios",
          difficulty: difficultyAt(index, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [studio, ...distractors].map((value) =>
            perLocale(() => value),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animeni qaysi studiya ishlab chiqargan?`
              : locale === "ru"
                ? `Какая студия выпустила аниме ${quoted(title, locale)}?`
                : `Which studio produced the anime ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} — ${studio} studiyasi ishi.`
              : locale === "ru"
                ? `${quoted(title, locale)} создано студией ${studio}.`
                : `${quoted(title, locale)} was produced by ${studio}.`,
          ),
        }),
      );
    });
  }

  /* ── 3. Janr (ortiqchasi) ─────────────────────────────────────────────── */
  {
    const pool = anime
      .filter((a) => a.genres.length >= 3)
      .slice(0, limits.genre);
    let added = 0;
    for (const item of pool) {
      if (added >= limits.genre) break;
      const key = `gen:genre:${item.id}`;
      const fake = ALL_GENRES.find((genre) => !item.genres.includes(genre));
      if (!fake) continue;
      const real = seededShuffle(item.genres, `${key}:real`).slice(0, 3);
      if (real.length < 3) continue;
      const title = displayTitle(item);
      const list = item.genres.join(", ");
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(added, Math.min(limits.genre, pool.length)),
          animeId: item.id,
          source: "generator",
          optionValues: [fake, ...real].map((value) => perLocale(() => value)),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Quyidagi janrlardan qaysi biri ${quoted(title, locale)} animening janrlari ro‘yxatida yo‘q?`
              : locale === "ru"
                ? `Какого из перечисленных жанров НЕТ в списке жанров аниме ${quoted(title, locale)}?`
                : `Which of these genres is NOT listed among the genres of the anime ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} janrlari: ${list}. «${fake}» esa ro‘yxatda yo‘q.`
              : locale === "ru"
                ? `Жанры ${quoted(title, locale)}: ${list}. Жанра «${fake}» среди них нет.`
                : `The genres of ${quoted(title, locale)} are ${list}. “${fake}” is not among them.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 4. Format ────────────────────────────────────────────────────────── */
  {
    const pool = anime
      .filter((a) => a.format && FORMAT_LABELS[a.format])
      .slice(0, limits.format);
    pool.forEach((item, index) => {
      const key = `gen:format:${item.id}`;
      const format = item.format!;
      const title = displayTitle(item);
      const distractors = seededShuffle(
        allFormats.filter((f) => f !== format),
        `${key}:d`,
      ).slice(0, 3);
      if (distractors.length < 3) return;
      const label = FORMAT_LABELS[format]!;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(index, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [format, ...distractors].map((f) => FORMAT_LABELS[f]!),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animening formati qaysi?`
              : locale === "ru"
                ? `В каком формате выпущено аниме ${quoted(title, locale)}?`
                : `What is the format of the anime ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animening formati — ${label[locale]}.`
              : locale === "ru"
                ? `Формат аниме ${quoted(title, locale)} — ${label[locale]}.`
                : `The format of ${quoted(title, locale)} is ${label[locale]}.`,
          ),
        }),
      );
    });
  }

  /* ── 5. Epizodlar soni ────────────────────────────────────────────────── */
  {
    const pool = anime
      .filter((a) => a.episodes != null && a.episodes >= 2 && a.episodes <= 600)
      .slice(0, limits.episodes);
    pool.forEach((item, index) => {
      const key = `gen:episodes:${item.id}`;
      const n = item.episodes!;
      const title = displayTitle(item);
      const nearby = [n - 1, n + 1, n + 2, n - 2, n + 3, n + 4, n + 5, n * 2];
      const common = [12, 13, 24, 25, 26, 11, 22, 10, 16, 50, 4, 6, 8];
      const candidates = uniq(
        [...nearby, ...common].filter((value) => value >= 2 && value <= 600 && value !== n),
      );
      const distractors = seededShuffle(candidates, `${key}:d`).slice(0, 3);
      if (distractors.length < 3) return;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(index, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [n, ...distractors].map((value) => perLocale(() => String(value))),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animening nechta qismi bor?`
              : locale === "ru"
                ? `Сколько эпизодов в аниме ${quoted(title, locale)}?`
                : `How many episodes does the anime ${quoted(title, locale)} have?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} — ${n} qismdan iborat.`
              : locale === "ru"
                ? `${quoted(title, locale)} состоит из ${n} эпизодов.`
                : `${quoted(title, locale)} has ${n} episodes.`,
          ),
        }),
      );
    });
  }

  /* ── 6. Klassika: o‘n yillik ──────────────────────────────────────────── */
  {
    const pool = anime
      .filter((a) => a.year != null && a.year <= 2005)
      .slice(0, limits.decade);
    pool.forEach((item, index) => {
      const key = `gen:decade:${item.id}`;
      const year = item.year!;
      const decade = decadeOf(year);
      const title = displayTitle(item);
      const distractors = seededShuffle(
        allDecades.filter((d) => d !== decade),
        `${key}:d`,
      ).slice(0, 3);
      if (distractors.length < 3) return;
      const correctLabel = decadeLabel(decade);
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "classics",
          difficulty: difficultyAt(index, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [decade, ...distractors].map((value) => decadeLabel(value)),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animening premyerasi qaysi o‘n yillikka to‘g‘ri keladi?`
              : locale === "ru"
                ? `В какое десятилетие состоялась премьера аниме ${quoted(title, locale)}?`
                : `In which decade did the anime ${quoted(title, locale)} premiere?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} ${year}-yilda chiqqan, ya’ni ${correctLabel.uz}.`
              : locale === "ru"
                ? `${quoted(title, locale)} вышло в ${year} году — это ${correctLabel.ru}.`
                : `${quoted(title, locale)} premiered in ${year}, in the ${correctLabel.en}.`,
          ),
        }),
      );
    });
  }

  /* ── 7. Qahramon → anime ──────────────────────────────────────────────── */
  {
    const pool = characters
      .filter((character) => {
        const item = byId.get(character.animeId);
        return item !== undefined && !nameGivesAway(character, item);
      })
      .slice(0, limits.characterAnime);
    let added = 0;
    for (const character of pool) {
      if (added >= limits.characterAnime) break;
      const item = byId.get(character.animeId)!;
      const key = `gen:character-anime:${character.id}`;
      const correctTitle = displayTitle(item);
      const distractors = pickDistinctAnime(titleUniverse, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [correctTitle],
        filter: (candidate) => !relatedIds(item).has(candidate.id),
      });
      if (distractors.length < 3) continue;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "characters",
          difficulty: difficultyAt(added, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [item, ...distractors].map((entry) =>
            perLocale(() => displayTitle(entry)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${character.nameFull} qaysi animening qahramoni?`
              : locale === "ru"
                ? `Персонаж ${character.nameFull} — герой какого аниме?`
                : `The character ${character.nameFull} is from which anime?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${character.nameFull} — ${quoted(correctTitle, locale)} qahramoni.`
              : locale === "ru"
                ? `${character.nameFull} — персонаж аниме ${quoted(correctTitle, locale)}.`
                : `${character.nameFull} is a character from the anime ${quoted(correctTitle, locale)}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 8. Musiqa (qo‘lda tanlangan) ─────────────────────────────────────── */
  {
    const songs = (input.curatedSongs ?? [])
      .map((song) => ({ song, item: byRomaji.get(song.animeRomaji) }))
      .filter((entry): entry is { song: CuratedSong; item: GenAnime } => Boolean(entry.item))
      .sort(
        (a, b) =>
          b.item.popularity - a.item.popularity || a.song.id.localeCompare(b.song.id),
      )
      .slice(0, limits.music);
    songs.forEach(({ song, item }, index) => {
      const key = `music:${song.id}`;
      const correctTitle = displayTitle(item);
      const distractors = seededShuffle(
        uniqueAnimeByTitle(titleUniverse, [correctTitle]),
        `${key}:d`,
      ).slice(0, 3);
      if (distractors.length < 3) return;
      const kind = SONG_KIND_LABELS[song.kind];
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "music",
          difficulty: difficultyAt(index, songs.length),
          animeId: item.id,
          source: "curated",
          optionValues: [item, ...distractors].map((entry) =>
            perLocale(() => displayTitle(entry)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(song.song, locale)} qo‘shig‘i qaysi animeda ${kind[locale]} sifatida yangraydi?`
              : locale === "ru"
                ? `В каком аниме песня ${quoted(song.song, locale)} звучит как ${kind[locale]}?`
                : `Which anime features the song ${quoted(song.song, locale)} as its ${kind[locale]} theme?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(song.song, locale)} (${song.artist}) — ${quoted(correctTitle, locale)} animening ${kind[locale]} qo‘shig‘i.`
              : locale === "ru"
                ? `${quoted(song.song, locale)} в исполнении ${song.artist} — ${kind[locale]} аниме ${quoted(correctTitle, locale)}.`
                : `${quoted(song.song, locale)} by ${song.artist} is the ${kind[locale]} theme of ${quoted(correctTitle, locale)}.`,
          ),
        }),
      );
    });
  }

  /* ── 9. Syujet (qo‘lda tanlangan) ─────────────────────────────────────── */
  {
    const plots = (input.curatedPlots ?? [])
      .map((plot) => ({ plot, item: byRomaji.get(plot.animeRomaji) }))
      .filter((entry): entry is { plot: CuratedPlot; item: GenAnime } => Boolean(entry.item))
      .sort(
        (a, b) =>
          b.item.popularity - a.item.popularity || a.plot.id.localeCompare(b.plot.id),
      )
      .slice(0, limits.plot);
    plots.forEach(({ plot, item }) => {
      const correct = plot.options[plot.correctIndex];
      if (!correct) return;
      const ordered = [
        correct,
        ...plot.options.filter((_, optionIndex) => optionIndex !== plot.correctIndex),
      ];
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: `plot:${plot.id}`,
          category: "plot",
          difficulty: Math.min(5, Math.max(1, plot.difficulty)),
          animeId: item.id,
          source: "curated",
          optionValues: ordered.map((option) => ({ ...option })),
          text: { ...plot.question },
          explanation: { ...plot.explanation },
        }),
      );
    });
  }

  /* ── 10. Janr (to‘g‘ri javob) ─────────────────────────────────────────── */
  {
    const pool = anime
      .filter(
        (a) =>
          a.genres.length >= 1 &&
          ALL_GENRES.filter((genre) => !a.genres.includes(genre)).length >= 3,
      )
      .slice(0, limits.genrePositive);
    pool.forEach((item, index) => {
      const key = `gen:genre-plus:${item.id}`;
      const title = displayTitle(item);
      const correct = seededShuffle(item.genres, `${key}:correct`)[0];
      if (!correct) return;
      const fakes = ALL_GENRES.filter((genre) => !item.genres.includes(genre));
      const distractors = seededShuffle(fakes, `${key}:d`).slice(0, 3);
      if (distractors.length < 3) return;
      const list = item.genres.join(", ");
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(index, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [correct, ...distractors].map((value) => perLocale(() => value)),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Quyidagi janrlardan qaysi biri ${quoted(title, locale)} animening janrlariga kiradi?`
              : locale === "ru"
                ? `Какой из перечисленных жанров относится к жанрам аниме ${quoted(title, locale)}?`
                : `Which of the following genres is one of the genres of ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} janrlari: ${list}. «${correct}» shu ro‘yxatda bor.`
              : locale === "ru"
                ? `Жанры ${quoted(title, locale)}: ${list}. «${correct}» входит в этот список.`
                : `The genres of ${quoted(title, locale)} are ${list}. “${correct}” is among them.`,
          ),
        }),
      );
    });
  }

  /* ── 11. Bir xil studiya ──────────────────────────────────────────────── */
  {
    const pool = anime
      .filter(
        (a) =>
          Boolean(a.studio?.trim()) &&
          (animeByStudio.get(a.studio!.trim().toLowerCase())?.length ?? 0) >= 2,
      )
      .slice(0, limits.sameStudio);
    let added = 0;
    for (const item of pool) {
      if (added >= limits.sameStudio) break;
      const key = `gen:same-studio:${item.id}`;
      const title = displayTitle(item);
      const studio = item.studio!.trim();
      const studioKey = studio.toLowerCase();
      const sameStudioList = animeByStudio.get(studioKey) ?? [];
      const correct = pickDistinctAnime(sameStudioList, {
        seed: `${key}:correct`,
        count: 1,
        excludeTitles: [title],
        filter: (candidate) => !relatedIds(item).has(candidate.id),
      })[0];
      if (!correct) continue;
      const correctTitle = displayTitle(correct);
      const distractors = pickDistinctAnime(titleUniverse, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [title, correctTitle],
        filter: (candidate) => (candidate.studio?.trim().toLowerCase() ?? "") !== studioKey,
      });
      if (distractors.length < 3) continue;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "studios",
          difficulty: difficultyAt(added, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [correct, ...distractors].map((candidate) =>
            perLocale(() => displayTitle(candidate)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} bilan bir xil studiyada qaysi anime ishlangan?`
              : locale === "ru"
                ? `Какое из этих аниме создано той же студией, что и ${quoted(title, locale)}?`
                : `Which of these anime was produced by the same studio as ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} va ${quoted(correctTitle, locale)} — ${studio} studiyasi ishlari.`
              : locale === "ru"
                ? `${quoted(title, locale)} и ${quoted(correctTitle, locale)} созданы студией ${studio}.`
                : `${quoted(title, locale)} and ${quoted(correctTitle, locale)} were produced by ${studio}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 12. Bir xil yil ──────────────────────────────────────────────────── */
  {
    const pool = anime
      .filter(
        (a) =>
          a.year != null && (animeByYear.get(a.year)?.length ?? 0) >= 2,
      )
      .slice(0, limits.sameYear);
    let added = 0;
    for (const item of pool) {
      if (added >= limits.sameYear) break;
      const year = item.year!;
      const key = `gen:same-year:${item.id}`;
      const title = displayTitle(item);
      const correct = pickDistinctAnime(animeByYear.get(year) ?? [], {
        seed: `${key}:correct`,
        count: 1,
        excludeTitles: [title],
        filter: (candidate) => !relatedIds(item).has(candidate.id),
      })[0];
      if (!correct) continue;
      const correctTitle = displayTitle(correct);
      const distractors = pickDistinctAnime(titleUniverse, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [title, correctTitle],
        filter: (candidate) => candidate.year != null && candidate.year !== year,
      });
      if (distractors.length < 3) continue;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(added, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [correct, ...distractors].map((candidate) =>
            perLocale(() => displayTitle(candidate)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Qaysi anime ${quoted(title, locale)} bilan bir xil yilda chiqqan?`
              : locale === "ru"
                ? `Какое аниме вышло в том же году, что и ${quoted(title, locale)}?`
                : `Which anime premiered in the same year as ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} va ${quoted(correctTitle, locale)} — ikkalasi ham ${year}-yilda chiqqan.`
              : locale === "ru"
                ? `${quoted(title, locale)} и ${quoted(correctTitle, locale)} вышли в ${year} году.`
                : `${quoted(title, locale)} and ${quoted(correctTitle, locale)} both premiered in ${year}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 13. Bir xil format ───────────────────────────────────────────────── */
  {
    const pool = anime
      .filter(
        (a) =>
          Boolean(a.format && FORMAT_LABELS[a.format]) &&
          (animeByFormat.get(a.format!)?.length ?? 0) >= 2,
      )
      .slice(0, limits.sameFormat);
    let added = 0;
    for (const item of pool) {
      if (added >= limits.sameFormat) break;
      const format = item.format!;
      const key = `gen:same-format:${item.id}`;
      const title = displayTitle(item);
      const correct = pickDistinctAnime(animeByFormat.get(format) ?? [], {
        seed: `${key}:correct`,
        count: 1,
        excludeTitles: [title],
        filter: (candidate) => !relatedIds(item).has(candidate.id),
      })[0];
      if (!correct) continue;
      const correctTitle = displayTitle(correct);
      const distractors = pickDistinctAnime(titleUniverse, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [title, correctTitle],
        filter: (candidate) => candidate.format !== format,
      });
      if (distractors.length < 3) continue;
      const label = FORMAT_LABELS[format]!;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(added, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [correct, ...distractors].map((candidate) =>
            perLocale(() => displayTitle(candidate)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Qaysi anime ${quoted(title, locale)} bilan bir xil formatda chiqqan?`
              : locale === "ru"
                ? `Какое аниме выпущено в том же формате, что и ${quoted(title, locale)}?`
                : `Which anime has the same format as ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} va ${quoted(correctTitle, locale)} — ikkalasi ham ${label.uz}.`
              : locale === "ru"
                ? `${quoted(title, locale)} и ${quoted(correctTitle, locale)} — оба ${label.ru}.`
                : `${quoted(title, locale)} and ${quoted(correctTitle, locale)} are both ${label.en}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 14. Ko‘proq epizod ───────────────────────────────────────────────── */
  {
    const pool = anime
      .filter((a) => a.episodes != null && a.episodes >= 2)
      .slice(0, limits.moreEpisodes);
    let added = 0;
    for (const item of pool) {
      if (added >= limits.moreEpisodes) break;
      const episodes = item.episodes!;
      const key = `gen:more-episodes:${item.id}`;
      const title = displayTitle(item);
      const correct = pickDistinctAnime(anime, {
        seed: `${key}:correct`,
        count: 1,
        excludeTitles: [title],
        filter: (candidate) =>
          candidate.episodes != null && candidate.episodes > episodes && !relatedIds(item).has(candidate.id),
      })[0];
      if (!correct) continue;
      const correctTitle = displayTitle(correct);
      const distractors = pickDistinctAnime(anime, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [title, correctTitle],
        filter: (candidate) => candidate.episodes != null && candidate.episodes < episodes,
      });
      if (distractors.length < 3) continue;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(added, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [correct, ...distractors].map((candidate) =>
            perLocale(() => displayTitle(candidate)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Quyidagi animelardan qaysi birida ${quoted(title, locale)} dan ko‘proq qism bor?`
              : locale === "ru"
                ? `В каком из этих аниме больше эпизодов, чем в ${quoted(title, locale)}?`
                : `Which of these anime has more episodes than ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} — ${episodes} qism, ${quoted(correctTitle, locale)} esa ${correct.episodes} qism.`
              : locale === "ru"
                ? `В ${quoted(title, locale)} — ${episodes} эпизодов, а в ${quoted(correctTitle, locale)} — ${correct.episodes}.`
                : `${quoted(title, locale)} has ${episodes} episodes, while ${quoted(correctTitle, locale)} has ${correct.episodes}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 15. Avvalroq chiqqan anime ───────────────────────────────────────── */
  {
    const pool = anime.filter((a) => a.year != null).slice(0, limits.earlierPremiere);
    let added = 0;
    for (const item of pool) {
      if (added >= limits.earlierPremiere) break;
      const year = item.year!;
      const key = `gen:earlier:${item.id}`;
      const title = displayTitle(item);
      const correct = pickDistinctAnime(anime, {
        seed: `${key}:correct`,
        count: 1,
        excludeTitles: [title],
        filter: (candidate) =>
          candidate.year != null && candidate.year < year && !relatedIds(item).has(candidate.id),
      })[0];
      if (!correct) continue;
      const correctTitle = displayTitle(correct);
      const distractors = pickDistinctAnime(anime, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [title, correctTitle],
        filter: (candidate) => candidate.year != null && candidate.year > year,
      });
      if (distractors.length < 3) continue;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "general",
          difficulty: difficultyAt(added, pool.length),
          animeId: item.id,
          source: "generator",
          optionValues: [correct, ...distractors].map((candidate) =>
            perLocale(() => displayTitle(candidate)),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Quyidagi animelardan qaysi biri ${quoted(title, locale)} dan oldin chiqqan?`
              : locale === "ru"
                ? `Какое из этих аниме вышло раньше, чем ${quoted(title, locale)}?`
                : `Which of these anime premiered before ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(correctTitle, locale)} ${correct.year}-yilda, ${quoted(title, locale)} esa ${year}-yilda chiqqan.`
              : locale === "ru"
                ? `${quoted(correctTitle, locale)} вышло в ${correct.year} году, а ${quoted(title, locale)} — в ${year}.`
                : `${quoted(correctTitle, locale)} premiered in ${correct.year}, before ${quoted(title, locale)} in ${year}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 16. Anime → qahramon ─────────────────────────────────────────────── */
  {
    let added = 0;
    for (const item of anime) {
      if (added >= limits.animeCharacter) break;
      const title = displayTitle(item);
      const localCharacters = (charactersByAnime.get(item.id) ?? [])
        .filter((character) => !nameGivesAway(character, item))
        .slice(0, charactersPerAnime);
      for (const character of localCharacters) {
        if (added >= limits.animeCharacter) break;
        const key = `gen:anime-character:${character.id}`;
        const distractors = pickDistinctCharacters(knownCharacters, {
          seed: `${key}:d`,
          count: 3,
          excludeNames: [character.nameFull],
          filter: (candidate) => !relatedIds(item).has(candidate.animeId),
        });
        if (distractors.length < 3) continue;
        questions.push(
          finalizeQuestion({
            dedupeKeyBase: key,
            category: "characters",
            difficulty: difficultyAt(added, Math.min(limits.animeCharacter, knownCharacters.length)),
            animeId: item.id,
            source: "generator",
            optionValues: [character, ...distractors].map((candidate) =>
              perLocale(() => candidate.nameFull),
            ),
            text: perLocale((locale) =>
              locale === "uz"
                ? `Quyidagi qahramonlardan qaysi biri ${quoted(title, locale)} animening qahramoni?`
                : locale === "ru"
                  ? `Какой из этих персонажей — герой аниме ${quoted(title, locale)}?`
                  : `Which of these characters is from the anime ${quoted(title, locale)}?`,
            ),
            explanation: perLocale((locale) =>
              locale === "uz"
                ? `${character.nameFull} — ${quoted(title, locale)} qahramoni.`
                : locale === "ru"
                  ? `${character.nameFull} — персонаж аниме ${quoted(title, locale)}.`
                  : `${character.nameFull} is a character from the anime ${quoted(title, locale)}.`,
            ),
          }),
        );
        added++;
      }
    }
  }

  /* ── 17. Qaysi qahramon bu animeda yo‘q? ──────────────────────────────── */
  {
    let added = 0;
    for (const item of anime) {
      if (added >= limits.animeCharacterMissing) break;
      const localCharacters = charactersByAnime.get(item.id) ?? [];
      if (localCharacters.length < 3) continue;
      const key = `gen:anime-character-missing:${item.id}`;
      const title = displayTitle(item);
      const locals = seededShuffle(localCharacters, `${key}:local`).slice(0, 3);
      if (locals.length < 3) continue;
      const outsider = pickDistinctCharacters(knownCharacters, {
        seed: `${key}:out`,
        count: 1,
        excludeNames: locals.map((character) => character.nameFull),
        filter: (candidate) => !relatedIds(item).has(candidate.animeId),
      })[0];
      if (!outsider) continue;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "characters",
          difficulty: difficultyAt(added, anime.length),
          animeId: item.id,
          source: "generator",
          optionValues: [outsider, ...locals].map((candidate) =>
            perLocale(() => candidate.nameFull),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `Quyidagi qahramonlardan qaysi biri ${quoted(title, locale)} animeda yo‘q?`
              : locale === "ru"
                ? `Какого из этих персонажей НЕТ в аниме ${quoted(title, locale)}?`
                : `Which of these characters is NOT from the anime ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${outsider.nameFull} — boshqa animening qahramoni; qolgan uchtasi ${quoted(title, locale)} dan.`
              : locale === "ru"
                ? `${outsider.nameFull} — персонаж другого аниме; остальные трое — из ${quoted(title, locale)}.`
                : `${outsider.nameFull} is from another anime; the other three are from ${quoted(title, locale)}.`,
          ),
        }),
      );
      added++;
    }
  }

  /* ── 18. Anime → opening qo‘shig‘i (qo‘lda tanlangan) ─────────────────── */
  {
    const songs = (input.curatedSongs ?? [])
      .map((song) => ({ song, item: byRomaji.get(song.animeRomaji) }))
      .filter((entry): entry is { song: CuratedSong; item: GenAnime } => Boolean(entry.item))
      .sort(
        (a, b) =>
          b.item.popularity - a.item.popularity || a.song.id.localeCompare(b.song.id),
      )
      .slice(0, limits.openingSong);
    songs.forEach(({ song, item }, index) => {
      const key = `gen:opening-song:${song.id}`;
      const title = displayTitle(item);
      const kind = SONG_KIND_LABELS[song.kind];
      const distractorSongs = seededShuffle(
        songs.filter(
          (other) =>
            other.song.id !== song.id &&
            other.item.id !== item.id &&
            other.song.song.toLowerCase() !== song.song.toLowerCase(),
        ),
        `${key}:d`,
      )
        .slice(0, 3)
        .map((other) => other.song.song);
      if (distractorSongs.length < 3) return;
      questions.push(
        finalizeQuestion({
          dedupeKeyBase: key,
          category: "music",
          difficulty: difficultyAt(index, songs.length),
          animeId: item.id,
          source: "curated",
          optionValues: [song.song, ...distractorSongs].map((value) =>
            perLocale(() => value),
          ),
          text: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(title, locale)} animening ${kind.uz} qo‘shig‘i qaysi?`
              : locale === "ru"
                ? `Какая песня звучит как ${kind.ru} в аниме ${quoted(title, locale)}?`
                : `Which song serves as the ${kind.en} for the anime ${quoted(title, locale)}?`,
          ),
          explanation: perLocale((locale) =>
            locale === "uz"
              ? `${quoted(song.song, locale)} (${song.artist}) — ${quoted(title, locale)} animening ${kind.uz} qo‘shig‘i.`
              : locale === "ru"
                ? `${quoted(song.song, locale)} в исполнении ${song.artist} — ${kind.ru} аниме ${quoted(title, locale)}.`
                : `${quoted(song.song, locale)} by ${song.artist} is the ${kind.en} theme of ${quoted(title, locale)}.`,
          ),
        }),
      );
    });
  }

  /* ── 19. Savoli kam animelar uchun qo‘shimcha savol ───────────────────── */
  {
    // Qahramonlari yo‘q filmlar va OVA’larda metama’lumot savollari eng qisqa
    // o‘yinga ham yetmaydi — faqat shunday animelarga yana bitta savol qo‘shiladi:
    // “keyinroq chiqqan”, eng yangi animelarga esa “kamroq qismli”.
    const perAnime = new Map<string, number>();
    for (const question of questions) {
      // Anime tanlanganda beriladigan savollargina hisoblanadi.
      if (!question.animeId) continue;
      if (ANSWER_IS_ANIME_PREFIXES.some((prefix) => question.dedupeKeyBase.startsWith(prefix))) continue;
      perAnime.set(question.animeId, (perAnime.get(question.animeId) ?? 0) + 1);
    }

    /** Bitta to‘g‘ri va uchta noto‘g‘ri anime; topilmasa null. */
    const comparisonOptions = (
      key: string,
      item: GenAnime,
      isCorrect: (candidate: GenAnime) => boolean,
      isWrong: (candidate: GenAnime) => boolean,
    ): GenAnime[] | null => {
      const title = displayTitle(item);
      const correct = pickDistinctAnime(anime, {
        seed: `${key}:correct`,
        count: 1,
        excludeTitles: [title],
        filter: (candidate) => isCorrect(candidate) && !relatedIds(item).has(candidate.id),
      })[0];
      if (!correct) return null;
      const distractors = pickDistinctAnime(anime, {
        seed: `${key}:d`,
        count: 3,
        excludeTitles: [title, displayTitle(correct)],
        filter: isWrong,
      });
      return distractors.length < 3 ? null : [correct, ...distractors];
    };

    const laterQuestion = (item: GenAnime, index: number): LocalizedQuestion | null => {
      const year = item.year;
      if (year == null) return null;
      const key = `gen:later:${item.id}`;
      const options = comparisonOptions(
        key,
        item,
        (candidate) => candidate.year != null && candidate.year > year,
        (candidate) => candidate.year != null && candidate.year < year,
      );
      if (!options) return null;
      const title = displayTitle(item);
      const correct = options[0]!;
      const correctTitle = displayTitle(correct);
      return finalizeQuestion({
        dedupeKeyBase: key,
        category: "general",
        difficulty: difficultyAt(index, anime.length),
        animeId: item.id,
        source: "generator",
        optionValues: options.map((candidate) => perLocale(() => displayTitle(candidate))),
        text: perLocale((locale) =>
          locale === "uz"
            ? `Quyidagi animelardan qaysi biri ${quoted(title, locale)} dan keyin chiqqan?`
            : locale === "ru"
              ? `Какое из этих аниме вышло позже, чем ${quoted(title, locale)}?`
              : `Which of these anime premiered after ${quoted(title, locale)}?`,
        ),
        explanation: perLocale((locale) =>
          locale === "uz"
            ? `${quoted(correctTitle, locale)} ${correct.year}-yilda, ${quoted(title, locale)} esa ${year}-yilda chiqqan.`
            : locale === "ru"
              ? `${quoted(correctTitle, locale)} вышло в ${correct.year} году, а ${quoted(title, locale)} — в ${year}.`
              : `${quoted(correctTitle, locale)} premiered in ${correct.year}, after ${quoted(title, locale)} in ${year}.`,
        ),
      });
    };

    const fewerEpisodesQuestion = (item: GenAnime, index: number): LocalizedQuestion | null => {
      const episodes = item.episodes;
      if (episodes == null) return null;
      const key = `gen:fewer-episodes:${item.id}`;
      const options = comparisonOptions(
        key,
        item,
        (candidate) => candidate.episodes != null && candidate.episodes < episodes,
        (candidate) => candidate.episodes != null && candidate.episodes > episodes,
      );
      if (!options) return null;
      const title = displayTitle(item);
      const correct = options[0]!;
      const correctTitle = displayTitle(correct);
      return finalizeQuestion({
        dedupeKeyBase: key,
        category: "general",
        difficulty: difficultyAt(index, anime.length),
        animeId: item.id,
        source: "generator",
        optionValues: options.map((candidate) => perLocale(() => displayTitle(candidate))),
        text: perLocale((locale) =>
          locale === "uz"
            ? `Quyidagi animelardan qaysi birida ${quoted(title, locale)} dan kamroq qism bor?`
            : locale === "ru"
              ? `В каком из этих аниме меньше эпизодов, чем в ${quoted(title, locale)}?`
              : `Which of these anime has fewer episodes than ${quoted(title, locale)}?`,
        ),
        explanation: perLocale((locale) =>
          locale === "uz"
            ? `${quoted(title, locale)} — ${episodes} qism, ${quoted(correctTitle, locale)} esa ${correct.episodes} qism.`
            : locale === "ru"
              ? `В ${quoted(title, locale)} — ${episodes} эпизодов, а в ${quoted(correctTitle, locale)} — ${correct.episodes}.`
              : `${quoted(title, locale)} has ${episodes} episodes, while ${quoted(correctTitle, locale)} has ${correct.episodes}.`,
        ),
      });
    };

    let added = 0;
    for (const [index, item] of anime.entries()) {
      if (added >= limits.laterPremiere) break;
      if ((perAnime.get(item.id) ?? 0) >= ALLOWED_ROUNDS[0]) continue;
      const question = laterQuestion(item, index) ?? fewerEpisodesQuestion(item, index);
      if (!question) continue;
      questions.push(question);
      added++;
    }
  }

  return questions;
}

/** Bir til uchun DB yozuvlariga aylantirish (import/seed skriptlari uchun). */
export function expandForLocale(
  questions: LocalizedQuestion[],
  locale: TriviaLocaleCode,
): Array<{
  dedupeKey: string;
  locale: TriviaLocaleCode;
  category: TriviaCategory;
  difficulty: number;
  text: string;
  explanation: string;
  animeId: string | null;
  source: string;
  options: Array<{ text: string; isCorrect: boolean; sortOrder: number }>;
}> {
  return questions.map((question) => ({
    dedupeKey: `${question.dedupeKeyBase}:${locale}`,
    locale,
    category: question.category,
    difficulty: question.difficulty,
    text: question.text[locale],
    explanation: question.explanation[locale],
    animeId: question.animeId,
    source: question.source,
    options: question.options[locale].map((text, index) => ({
      text,
      isCorrect: index === question.correctIndex,
      sortOrder: index,
    })),
  }));
}
