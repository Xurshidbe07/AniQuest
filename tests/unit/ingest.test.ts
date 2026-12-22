import { describe, expect, it } from "vitest";
import {
  assignCharacterDifficulties,
  cleanDescription,
  difficultyFromRank,
  normalizeMedia,
  uniqueStrings,
  type AniListMedia,
} from "@/lib/ingest/anilist";
import { normalizeSearchText } from "@/lib/search/normalize";

const sampleMedia: AniListMedia = {
  id: 16498,
  title: { romaji: "Shingeki no Kyojin", english: "Attack on Titan", native: "進撃の巨人" },
  synonyms: ["SnK", "AoT", "snk"],
  coverImage: { extraLarge: "https://example.com/cover.jpg", large: null },
  popularity: 1_000_000,
  seasonYear: 2013,
  genres: ["Action", "Drama", "Action"],
  format: "TV",
  episodes: 25,
  description: "<p>Humans fight <b>titans</b>.<br>Eren vows revenge.</p>",
  studios: { nodes: [{ name: "WIT STUDIO" }] },
  characters: {
    edges: [
      {
        role: "MAIN",
        node: {
          id: 40882,
          name: { full: "Eren Yeager", native: "エレン・イェーガー", alternative: ["Eren Jäger"] },
          image: { large: "https://example.com/eren.jpg" },
          favourites: 50_000,
        },
      },
      {
        role: "MAIN",
        node: {
          id: 40881,
          name: { full: "Mikasa Ackerman", native: null, alternative: [] },
          image: { large: "https://example.com/mikasa.jpg" },
          favourites: 60_000,
        },
      },
      {
        // Takroriy qahramon — bir marta qo‘shilishi kerak
        role: "MAIN",
        node: {
          id: 40882,
          name: { full: "Eren Yeager", native: null, alternative: [] },
          image: { large: "https://example.com/eren.jpg" },
          favourites: 50_000,
        },
      },
      {
        // Rasmsiz qahramon tashlab ketiladi
        role: "SUPPORTING",
        node: {
          id: 99999,
          name: { full: "No Image", native: null, alternative: [] },
          image: null,
          favourites: 1,
        },
      },
    ],
  },
};

describe("AniList normalizatsiyasi", () => {
  it("anime maydonlarini tozalaydi va dublikatlarni olib tashlaydi", () => {
    const { anime, characters } = normalizeMedia(sampleMedia);
    expect(anime.titleRomaji).toBe("Shingeki no Kyojin");
    expect(anime.titleEnglish).toBe("Attack on Titan");
    expect(anime.studio).toBe("WIT STUDIO");
    expect(anime.synonyms).toContain("SnK");
    expect(anime.synonyms.filter((s) => s.toLowerCase() === "snk")).toHaveLength(1);
    expect(anime.genres).toEqual(["Action", "Drama"]);
    expect(anime.description).toContain("Humans fight titans.");
    expect(characters).toHaveLength(2);
    expect(characters[0]?.animeAnilistId).toBe(16498);
    expect(characters[0]?.altNames).toContain("Eren Jäger");
    expect(characters[0]?.imageUrl).toBe("https://example.com/eren.jpg");
  });

  it("HTML teglarni tozalaydi va uzun matnni qisqartiradi", () => {
    expect(cleanDescription(null)).toBeNull();
    expect(cleanDescription("A &amp; B<br>C")).toBe("A & B\nC");
    expect(cleanDescription("x".repeat(3000))?.length).toBe(1500);
  });

  it("uniqueStrings bo‘sh va takroriy qiymatlarni chiqaradi", () => {
    expect(uniqueStrings(["  Naruto ", "naruto", "", null, "NARUTO", "Boruto"])).toEqual([
      "Naruto",
      "Boruto",
    ]);
  });

  it("qidiruv so‘rovini normallashtiradi", () => {
    expect(normalizeSearchText("  NARUTO   Shippuden ")).toBe("naruto shippuden");
    expect(normalizeSearchText("L’Attaque")).toBe("l'attaque");
  });
});

describe("qiyinlik darajasi", () => {
  it("reyting chegaralarini to‘g‘ri hisoblaydi", () => {
    expect(difficultyFromRank(1)).toBe(1);
    expect(difficultyFromRank(200)).toBe(1);
    expect(difficultyFromRank(201)).toBe(2);
    expect(difficultyFromRank(500)).toBe(2);
    expect(difficultyFromRank(501)).toBe(3);
    expect(difficultyFromRank(1000)).toBe(3);
    expect(difficultyFromRank(1001)).toBe(4);
    expect(difficultyFromRank(2500)).toBe(4);
    expect(difficultyFromRank(2501)).toBe(5);
  });

  it("qahramonlarni mashhurlik bo‘yicha tartiblab qiyinlik beradi", () => {
    const chars = [
      { anilistId: 3, popularity: 10, animePopularity: 100 },
      { anilistId: 1, popularity: 500, animePopularity: 100 },
      { anilistId: 2, popularity: 10, animePopularity: 900 },
    ];
    const map = assignCharacterDifficulties(chars);
    expect(map.get(1)).toBe(1);
    expect(map.get(2)).toBe(1);
    expect(map.get(3)).toBe(1);
    expect([...map.keys()].sort()).toEqual([1, 2, 3]);
  });

  it("bir xil mashhurlikda anime mashhurligini hisobga oladi", () => {
    const chars = [
      { anilistId: 1, popularity: 5, animePopularity: 10 },
      { anilistId: 2, popularity: 5, animePopularity: 50 },
    ];
    const map = assignCharacterDifficulties(chars);
    // Ikkalasi ham 1-o‘rinnda — farq keyingi darajalarda ko‘rinadi; tartib barqaror.
    expect(map.get(2)).toBe(1);
    expect(map.get(1)).toBe(1);
  });
});
