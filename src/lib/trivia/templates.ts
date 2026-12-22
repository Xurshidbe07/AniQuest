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
import type { CuratedPlot, CuratedSong } from "./curated";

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

function finalizeQuestion(draft: QuestionDraft): LocalizedQuestion {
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

export type TemplateKind =
  | "year"
  | "studio"
  | "genre"
  | "format"
  | "episodes"
  | "decade"
  | "characterAnime"
  | "music"
  | "plot";

const DEFAULT_LIMITS: Record<TemplateKind, number> = {
  year: 60,
  studio: 60,
  genre: 50,
  format: 40,
  episodes: 40,
  decade: 35,
  characterAnime: 50,
  music: 100,
  plot: 100,
};

export function generateTriviaQuestions(input: {
  anime: GenAnime[];
  characters: GenCharacter[];
  curatedSongs?: CuratedSong[];
  curatedPlots?: CuratedPlot[];
  /** Har bir shablondan olinadigan savollar soni (testlarni yengillashtirish uchun sozlanadi). */
  limits?: Partial<Record<TemplateKind, number>>;
}): LocalizedQuestion[] {
  const overrides = input.limits ?? {};
  const limits: Record<TemplateKind, number> = { ...DEFAULT_LIMITS, ...overrides };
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
      .filter((character) => byId.has(character.animeId))
      .slice(0, limits.characterAnime);
    let added = 0;
    for (const character of pool) {
      if (added >= limits.characterAnime) break;
      const item = byId.get(character.animeId)!;
      const key = `gen:character-anime:${character.id}`;
      const correctTitle = displayTitle(item);
      const distractors = seededShuffle(
        uniqueAnimeByTitle(titleUniverse, [correctTitle]),
        `${key}:d`,
      ).slice(0, 3);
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
