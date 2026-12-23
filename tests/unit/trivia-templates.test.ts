import { describe, expect, it } from "vitest";
import {
  TRIVIA_LOCALES,
  displayTitle,
  expandForLocale,
  generateTriviaQuestions,
  type GenAnime,
  type GenCharacter,
} from "@/lib/trivia/templates";
import { CURATED_PLOTS, CURATED_SONGS } from "@/lib/trivia/curated";

const ANIME: GenAnime[] = [
  { id: "a01", titleRomaji: "Tokyo Ghoul", titleEnglish: "Tokyo Ghoul", year: 2014, studio: "Studio Pierrot", genres: ["Action", "Drama", "Horror", "Supernatural"], format: "TV", episodes: 12, popularity: 100 },
  { id: "a02", titleRomaji: "Kimetsu no Yaiba", titleEnglish: "Demon Slayer: Kimetsu no Yaiba", year: 2019, studio: "ufotable", genres: ["Action", "Adventure", "Fantasy"], format: "TV", episodes: 26, popularity: 99 },
  { id: "a03", titleRomaji: "NARUTO", titleEnglish: "Naruto", year: 2002, studio: "Studio Pierrot", genres: ["Action", "Adventure", "Fantasy"], format: "TV", episodes: 220, popularity: 98 },
  { id: "a04", titleRomaji: "ONE PIECE", titleEnglish: "One Piece", year: 1999, studio: "Toei Animation", genres: ["Action", "Adventure", "Fantasy"], format: "TV", episodes: 500, popularity: 97 },
  { id: "a05", titleRomaji: "Shingeki no Kyojin", titleEnglish: "Attack on Titan", year: 2013, studio: "WIT STUDIO", genres: ["Action", "Drama", "Fantasy"], format: "TV", episodes: 25, popularity: 96 },
  { id: "a06", titleRomaji: "Boku no Hero Academia", titleEnglish: "My Hero Academia", year: 2016, studio: "Bones", genres: ["Action", "Adventure", "Comedy"], format: "TV", episodes: 13, popularity: 95 },
  { id: "a07", titleRomaji: "Sword Art Online", titleEnglish: "Sword Art Online", year: 2012, studio: "A-1 Pictures", genres: ["Action", "Adventure", "Fantasy"], format: "TV", episodes: 25, popularity: 94 },
  { id: "a08", titleRomaji: "DEATH NOTE", titleEnglish: "Death Note", year: 2006, studio: "Madhouse", genres: ["Mystery", "Psychological", "Supernatural", "Thriller"], format: "TV", episodes: 37, popularity: 93 },
  { id: "a09", titleRomaji: "Cowboy Bebop", titleEnglish: "Cowboy Bebop", year: 1998, studio: "Sunrise", genres: ["Action", "Adventure", "Sci-Fi"], format: "TV", episodes: 26, popularity: 92 },
  { id: "a10", titleRomaji: "Steins;Gate", titleEnglish: null, year: 2011, studio: "White Fox", genres: ["Drama", "Sci-Fi", "Thriller"], format: "TV", episodes: 24, popularity: 91 },
  { id: "a11", titleRomaji: "Koe no Katachi", titleEnglish: "A Silent Voice", year: 2016, studio: "Kyoto Animation", genres: ["Drama", "Romance", "Slice of Life"], format: "MOVIE", episodes: 1, popularity: 90 },
  { id: "a12", titleRomaji: "FLCL", titleEnglish: "FLCL", year: 2000, studio: "Gainax", genres: ["Action", "Comedy", "Mecha", "Sci-Fi"], format: "OVA", episodes: 6, popularity: 89 },
  { id: "a13", titleRomaji: "Cyberpunk: Edgerunners", titleEnglish: "Cyberpunk: Edgerunners", year: 2022, studio: "Trigger", genres: ["Action", "Drama", "Sci-Fi"], format: "ONA", episodes: 10, popularity: 88 },
  { id: "a14", titleRomaji: "Kaguya-sama wa Kokurasetai", titleEnglish: "Kaguya-sama: Love Is War", year: 2019, studio: "A-1 Pictures", genres: ["Comedy", "Psychological", "Romance"], format: "SPECIAL", episodes: 12, popularity: 87 },
  { id: "a15", titleRomaji: "Aggressive Retsuko", titleEnglish: "Aggretsuko", year: 2016, studio: "Fanworks", genres: ["Comedy", "Music", "Slice of Life"], format: "TV_SHORT", episodes: 10, popularity: 86 },
];

const CHARACTERS: GenCharacter[] = [
  { id: "c1", nameFull: "Ken Kaneki", animeId: "a01", popularity: 100 },
  { id: "c2", nameFull: "Tanjiro Kamado", animeId: "a02", popularity: 99 },
  { id: "c3", nameFull: "Naruto Uzumaki", animeId: "a03", popularity: 98 },
  { id: "c4", nameFull: "Monkey D. Luffy", animeId: "a04", popularity: 97 },
  { id: "c5", nameFull: "Eren Yeager", animeId: "a05", popularity: 96 },
  { id: "c6", nameFull: "Levi Ackerman", animeId: "a05", popularity: 95 },
  { id: "c7", nameFull: "Unknown Hero", animeId: "missing", popularity: 94 },
];

const SONGS = CURATED_SONGS.slice(0, 2); // unravel (Tokyo Ghoul), gurenge (Kimetsu no Yaiba)
const PLOTS = CURATED_PLOTS.slice(0, 2); // naruto-village, onepiece-treasure

function generate() {
  return generateTriviaQuestions({
    anime: ANIME,
    characters: CHARACTERS,
    curatedSongs: SONGS,
    curatedPlots: PLOTS,
  });
}

describe("trivia generator", () => {
  const questions = generate();

  it("kutilgan shablonlar va sonlarni yaratadi", () => {
    const count = (prefix: string) =>
      questions.filter((question) => question.dedupeKeyBase.startsWith(prefix)).length;
    expect(count("gen:year:")).toBe(15);
    expect(count("gen:studio:")).toBe(15);
    expect(count("gen:genre:")).toBe(15);
    expect(count("gen:genre-plus:")).toBe(15);
    expect(count("gen:format:")).toBe(15);
    expect(count("gen:episodes:")).toBe(14); // 1 qismli film chiqarib tashlanadi
    expect(count("gen:decade:")).toBe(4); // 1998, 1999, 2000, 2002
    expect(count("gen:character-anime:")).toBe(5); // mavjud bo‘lmagan anime va “Naruto Uzumaki” tushmaydi
    expect(count("gen:anime-character:")).toBe(5); // har bir animedan ko‘pi bilan 2 ta, nomdoshsiz
    expect(count("gen:anime-character-missing:")).toBe(0); // 3+ qahramonli anime yo‘q
    expect(count("gen:same-studio:")).toBe(4); // Studio Pierrot ×2, A-1 Pictures ×2
    expect(count("gen:same-year:")).toBe(5); // 2016 ×3, 2019 ×2
    expect(count("gen:same-format:")).toBe(10); // faqat TV formati bir nechta animeda bor
    expect(count("gen:more-episodes:")).toBe(10);
    expect(count("gen:earlier:")).toBe(11);
    expect(count("gen:opening-song:")).toBe(0); // 4 tadan kam qo‘shiq — savol yaratilmaydi
    expect(count("gen:later:")).toBe(5); // faqat 10 tadan kam savoli bor animelar
    expect(count("gen:fewer-episodes:")).toBe(3); // “keyinroq” savoli tuzib bo‘lmaydiganlar
    expect(count("music:")).toBe(2);
    expect(count("plot:")).toBe(2);
    expect(questions).toHaveLength(155);
    expect(new Set(questions.map((question) => question.dedupeKeyBase)).size).toBe(questions.length);
  });

  it("har bir anime qamrab olinadi va kamida 6 xil savolga ega", () => {
    for (const anime of ANIME) {
      const count = questions.filter((question) => question.animeId === anime.id).length;
      // Kichik fixture’da hatto yakkaxon ONA ham kamida 6 savol oladi.
      expect(count, anime.titleRomaji).toBeGreaterThanOrEqual(6);
    }
  });

  it("“keyinroq chiqqan” savoli faqat savoli kam animelarga qo‘shiladi", () => {
    for (const anime of ANIME) {
      const own = questions.filter((question) => question.animeId === anime.id);
      const later = own.filter((question) => question.dedupeKeyBase.startsWith("gen:later:"));
      // Qo‘shimcha savolsiz 10 taga yetgan animega u yaratilmaydi.
      if (own.length - later.length >= 10) expect(later, anime.titleRomaji).toHaveLength(0);
      for (const question of later) {
        const year = (title: string) => ANIME.find((item) => displayTitle(item) === title)!.year!;
        const options = question.options.en;
        options.forEach((title, index) => {
          if (index === question.correctIndex) expect(year(title)).toBeGreaterThan(anime.year!);
          else expect(year(title)).toBeLessThan(anime.year!);
        });
      }
    }
  });

  it("variantlarda bir xil franshiza takrorlanmaydi", () => {
    const normalized = (value: string) =>
      value
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
    const sameFranchise = (a: string, b: string) =>
      a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
    const titleTemplates = [
      "gen:same-studio:",
      "gen:same-year:",
      "gen:same-format:",
      "gen:more-episodes:",
      "gen:earlier:",
      "gen:later:",
      "gen:fewer-episodes:",
      "gen:character-anime:",
    ];
    for (const question of questions) {
      if (!titleTemplates.some((prefix) => question.dedupeKeyBase.startsWith(prefix))) continue;
      const options = question.options.en.map(normalized);
      for (let i = 0; i < options.length; i++) {
        for (let j = i + 1; j < options.length; j++) {
          expect(
            sameFranchise(options[i]!, options[j]!),
            `${question.dedupeKeyBase}: ${question.options.en[i]} / ${question.options.en[j]}`,
          ).toBe(false);
        }
      }
    }
  });

  it("eng yangi animega “keyinroq” o‘rniga “kamroq qismli” savol beriladi", () => {
    const newest = ANIME.find((item) => item.id === "a13")!; // 2022 — fixture’dagi eng yangisi
    const own = questions.filter((question) => question.animeId === newest.id);
    expect(own.some((question) => question.dedupeKeyBase === `gen:later:${newest.id}`)).toBe(false);
    const fallback = own.find((question) => question.dedupeKeyBase === `gen:fewer-episodes:${newest.id}`)!;
    const episodes = (title: string) => ANIME.find((item) => displayTitle(item) === title)!.episodes!;
    fallback.options.en.forEach((title, index) => {
      if (index === fallback.correctIndex) expect(episodes(title)).toBeLessThan(newest.episodes!);
      else expect(episodes(title)).toBeGreaterThan(newest.episodes!);
    });
  });

  it("javobi o‘zidan ko‘rinib turadigan savol yaratilmaydi", () => {
    const base = { genres: ["Action"], format: "TV", episodes: 12 };
    const anime: GenAnime[] = [
      { ...base, id: "s3", titleRomaji: "Shingeki no Kyojin Season 3", titleEnglish: "Attack on Titan Season 3", year: 2018, studio: "WIT STUDIO", popularity: 100 },
      { ...base, id: "lg", titleRomaji: "Shingeki no Kyojin: LOST GIRLS", titleEnglish: "Attack on Titan: Lost Girls", year: 2017, studio: "WIT STUDIO", popularity: 90 },
      { ...base, id: "vs", titleRomaji: "Vinland Saga", titleEnglish: "Vinland Saga", year: 2019, studio: "WIT STUDIO", popularity: 80 },
      { ...base, id: "yo", titleRomaji: "Akatsuki no Yona", titleEnglish: "Yona of the Dawn", year: 2014, studio: "Studio Pierrot", popularity: 70 },
      { ...base, id: "dn", titleRomaji: "DEATH NOTE", titleEnglish: "Death Note", year: 2006, studio: "Madhouse", popularity: 60 },
      { ...base, id: "sg", titleRomaji: "Steins;Gate", titleEnglish: null, year: 2011, studio: "White Fox", popularity: 50 },
    ];
    const characters: GenCharacter[] = [
      { id: "c1", nameFull: "Yona", animeId: "yo", popularity: 10 },
      { id: "c2", nameFull: "Eren Yeager", animeId: "lg", popularity: 9 },
      { id: "c3", nameFull: "Light Yagami", animeId: "dn", popularity: 8 },
      { id: "c4", nameFull: "Rintarou Okabe", animeId: "sg", popularity: 7 },
      { id: "c5", nameFull: "Thorfinn", animeId: "vs", popularity: 6 },
      { id: "c6", nameFull: "Annie Leonhart", animeId: "s3", popularity: 5 },
    ];
    const result = generateTriviaQuestions({ anime, characters });
    const sameStudio = result.find((question) => question.dedupeKeyBase === "gen:same-studio:s3")!;
    expect(sameStudio.options.en[sameStudio.correctIndex]).toBe("Vinland Saga");
    expect(result.some((question) => question.dedupeKeyBase.includes(":c1"))).toBe(false);
    // Shu franshizaning boshqa faslidagi qahramon noto‘g‘ri variant bo‘la olmaydi.
    const whoIsIn = result.find((question) => question.dedupeKeyBase === "gen:anime-character:c6")!;
    expect(whoIsIn.options.en).not.toContain("Eren Yeager");
  });

  it("anime → opening qo‘shig‘i yetarli qo‘shiq bo‘lsa yaratiladi", () => {
    const customSongs = [
      { id: "s1", animeRomaji: "Tokyo Ghoul", song: "Unravel", artist: "TK", kind: "opening" as const },
      { id: "s2", animeRomaji: "NARUTO", song: "Blue Bird", artist: "Ikimonogakari", kind: "opening" as const },
      { id: "s3", animeRomaji: "ONE PIECE", song: "We Are!", artist: "Hiroshi Kitadani", kind: "opening" as const },
      { id: "s4", animeRomaji: "Shingeki no Kyojin", song: "Guren no Yumiya", artist: "Linked Horizon", kind: "opening" as const },
    ];
    const result = generateTriviaQuestions({
      anime: ANIME,
      characters: CHARACTERS,
      curatedSongs: customSongs,
      curatedPlots: [],
      limits: { openingSong: 10 },
    });
    const opening = result.filter((question) => question.dedupeKeyBase.startsWith("gen:opening-song:"));
    expect(opening).toHaveLength(4);
    const unravel = opening.find((question) => question.dedupeKeyBase === "gen:opening-song:s1")!;
    expect(unravel.category).toBe("music");
    expect(unravel.animeId).toBe("a01");
    expect(unravel.options.en[unravel.correctIndex]).toBe("Unravel");
    expect(unravel.text.en).toContain("Tokyo Ghoul");
  });

  it("3+ qahramonli anime uchun «qaysi qahramon bu animeda yo‘q?» savolini yaratadi", () => {
    const characters: GenCharacter[] = [
      ...CHARACTERS,
      { id: "c8", nameFull: "Touka Kirishima", animeId: "a01", popularity: 90 },
      { id: "c9", nameFull: "Rize Kamishiro", animeId: "a01", popularity: 89 },
    ];
    const result = generateTriviaQuestions({
      anime: ANIME,
      characters,
      limits: { animeCharacterMissing: 10 },
    });
    const missing = result.filter((question) =>
      question.dedupeKeyBase.startsWith("gen:anime-character-missing:"),
    );
    expect(missing).toHaveLength(1);
    const question = missing[0]!;
    expect(question.animeId).toBe("a01");
    expect(question.category).toBe("characters");
    const correct = question.options.en[question.correctIndex]!;
    expect(["Ken Kaneki", "Touka Kirishima", "Rize Kamishiro"]).not.toContain(correct);
    expect(question.options.en.filter((option) => option !== correct)).toHaveLength(3);
  });

  it("har bir savol 3 tilda matn, izoh va 4 ta noyob variantga ega", () => {
    const nonEmpty = (value: string) => typeof value === "string" && value.trim().length > 0;
    for (const question of questions) {
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThanOrEqual(3);
      expect(question.difficulty).toBeGreaterThanOrEqual(1);
      expect(question.difficulty).toBeLessThanOrEqual(5);
      for (const locale of TRIVIA_LOCALES) {
        expect(nonEmpty(question.text[locale]), `${question.dedupeKeyBase}:text:${locale}`).toBe(true);
        expect(nonEmpty(question.explanation[locale]), `${question.dedupeKeyBase}:exp:${locale}`).toBe(true);
        const options = question.options[locale];
        expect(options, `${question.dedupeKeyBase}:options:${locale}`).toHaveLength(4);
        for (const option of options) {
          expect(nonEmpty(option), `${question.dedupeKeyBase}:opt:${locale}`).toBe(true);
        }
        expect(new Set(options.map((option) => option.toLowerCase())).size).toBe(4);
      }
    }
  });

  it("tillar bo‘yicha matnlar farq qiladi (tarjima qilingan)", () => {
    const sample = questions.find((question) => question.dedupeKeyBase.startsWith("gen:year:"))!;
    expect(new Set(TRIVIA_LOCALES.map((locale) => sample.text[locale])).size).toBe(3);
    expect(new Set(TRIVIA_LOCALES.map((locale) => sample.explanation[locale])).size).toBe(3);
  });

  it("deterministik: kirish tartibi o‘zgarsa ham natija bir xil", () => {
    const reversed = generateTriviaQuestions({
      anime: [...ANIME].reverse(),
      characters: [...CHARACTERS].reverse(),
      curatedSongs: SONGS,
      curatedPlots: PLOTS,
    });
    expect(reversed).toEqual(questions);
  });

  it("sonli variantlar barcha tillarda bir xil va to‘g‘ri javobni ko‘rsatadi", () => {
    const yearQuestion = questions.find(
      (question) => question.dedupeKeyBase === "gen:year:a05",
    )!;
    expect(yearQuestion.options.uz).toEqual(yearQuestion.options.ru);
    expect(yearQuestion.options.ru).toEqual(yearQuestion.options.en);
    expect(yearQuestion.options.uz[yearQuestion.correctIndex]).toBe("2013");
    expect(yearQuestion.options.uz.filter((value) => value === "2013")).toHaveLength(1);
    expect(yearQuestion.text.en).toContain("Attack on Titan");
    expect(yearQuestion.text.ru).toContain("«Attack on Titan»");
  });

  it("musiqa savoli qo‘shiq kuylangan animeni to‘g‘ri javob qiladi", () => {
    const music = questions.find((question) => question.dedupeKeyBase === "music:unravel")!;
    expect(music.category).toBe("music");
    expect(music.source).toBe("curated");
    expect(music.animeId).toBe("a01");
    for (const locale of TRIVIA_LOCALES) {
      const correct = music.options[locale][music.correctIndex];
      expect(correct).toBe(displayTitle(ANIME[0]!));
      expect(music.text[locale]).toContain("Unravel");
    }
  });

  it("syujet savoli qo‘lda belgilangan correctIndex va matnni saqlaydi", () => {
    const plot = PLOTS[0]!;
    const question = questions.find(
      (item) => item.dedupeKeyBase === `plot:${plot.id}`,
    )!;
    expect(question.category).toBe("plot");
    expect(question.source).toBe("curated");
    expect(question.animeId).toBe("a03");
    for (const locale of TRIVIA_LOCALES) {
      expect(question.text[locale]).toBe(plot.question[locale]);
      expect(question.explanation[locale]).toBe(plot.explanation[locale]);
      expect(question.options[locale][question.correctIndex]).toBe(
        plot.options[plot.correctIndex]![locale],
      );
    }
  });

  it("format va o‘n yillik variantlari har bir tilda tarjimalanadi", () => {
    const format = questions.find((question) => question.dedupeKeyBase === "gen:format:a01")!;
    expect(format.options.uz).toContain("TV serial");
    expect(format.options.ru).toContain("ТВ-сериал");
    expect(format.options.en).toContain("TV series");
    expect(format.options.uz[format.correctIndex]).toBe("TV serial");

    const decade = questions.find((question) => question.dedupeKeyBase === "gen:decade:a09")!;
    // 1998 → 1990-yillar
    expect(decade.options.uz[decade.correctIndex]).toBe("1990-yillar");
    expect(decade.options.ru[decade.correctIndex]).toBe("1990-е годы");
    expect(decade.options.en[decade.correctIndex]).toBe("1990s");
  });

  it("qiyinlik darajalari 1..5 ni qamrab oladi", () => {
    expect([...new Set(questions.map((question) => question.difficulty))].sort()).toEqual([
      1, 2, 3, 4, 5,
    ]);
    const yearLevels = questions
      .filter((question) => question.dedupeKeyBase.startsWith("gen:year:"))
      .map((question) => question.difficulty);
    for (let level = 1; level <= 5; level++) {
      expect(yearLevels.filter((value) => value === level).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("mavjud bo‘lmagan animega bog‘langan curated savollar tashlab ketiladi", () => {
    const result = generateTriviaQuestions({
      anime: ANIME,
      characters: [],
      curatedSongs: CURATED_SONGS.filter((song) => song.animeRomaji === "Not In Fixture"),
      curatedPlots: CURATED_PLOTS.filter((plot) => plot.animeRomaji === "Not In Fixture"),
    });
    expect(result.some((question) => question.source === "curated")).toBe(false);
  });

  it("limits har bir shablon hajmini cheklaydi", () => {
    const limited = generateTriviaQuestions({
      anime: ANIME,
      characters: CHARACTERS,
      curatedSongs: SONGS,
      curatedPlots: PLOTS,
      limits: { year: 3, studio: 2, music: 1, characterAnime: 4 },
    });
    const keys = limited.map((question) => question.dedupeKeyBase);
    expect(keys.filter((key) => key.startsWith("gen:year:"))).toHaveLength(3);
    expect(keys.filter((key) => key.startsWith("gen:studio:"))).toHaveLength(2);
    expect(keys.filter((key) => key.startsWith("music:"))).toHaveLength(1);
    expect(keys.filter((key) => key.startsWith("gen:character-anime:"))).toHaveLength(4);
  });
});

describe("expandForLocale", () => {
  const questions = generate();

  it("har bir til uchun DB yozuvlarini to‘g‘ri shakllantiradi", () => {
    for (const locale of TRIVIA_LOCALES) {
      const rows = expandForLocale(questions, locale);
      expect(rows).toHaveLength(questions.length);
      rows.forEach((row, index) => {
        const source = questions[index]!;
        expect(row.locale).toBe(locale);
        expect(row.dedupeKey).toBe(`${source.dedupeKeyBase}:${locale}`);
        expect(row.dedupeKey.endsWith(`:${locale}`)).toBe(true);
        expect(row.text).toBe(source.text[locale]);
        expect(row.explanation).toBe(source.explanation[locale]);
        expect(row.category).toBe(source.category);
        expect(row.difficulty).toBe(source.difficulty);
        expect(row.options).toHaveLength(4);
        row.options.forEach((option, optionIndex) => {
          expect(option.sortOrder).toBe(optionIndex);
          expect(option.text).toBe(source.options[locale][optionIndex]);
          expect(option.isCorrect).toBe(optionIndex === source.correctIndex);
        });
        expect(row.options.filter((option) => option.isCorrect)).toHaveLength(1);
      });
      // dedupeKey’lar bir xil tilda takrorlanmaydi
      expect(new Set(rows.map((row) => row.dedupeKey)).size).toBe(rows.length);
    }
  });

  it("turli tillardagi dedupeKey’lar farq qiladi", () => {
    const keys = TRIVIA_LOCALES.flatMap((locale) =>
      expandForLocale(questions, locale).map((row) => row.dedupeKey),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("displayTitle", () => {
  it("inglizcha nom bo‘lsa uni, bo‘lmasa romajini qaytaradi", () => {
    expect(displayTitle({ titleRomaji: "Shingeki no Kyojin", titleEnglish: "Attack on Titan" })).toBe(
      "Attack on Titan",
    );
    expect(displayTitle({ titleRomaji: "Steins;Gate", titleEnglish: null })).toBe("Steins;Gate");
    expect(displayTitle({ titleRomaji: "Steins;Gate", titleEnglish: "   " })).toBe("Steins;Gate");
  });
});
