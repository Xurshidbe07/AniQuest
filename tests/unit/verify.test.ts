import { describe, expect, it } from "vitest";
import {
  areNamesEquivalent,
  buildAcceptedAnimeNames,
  buildAcceptedCharacterNames,
  compactAnswer,
  levenshteinDistance,
  matchAcceptedAnswer,
  normalizeAnswer,
  trigramSimilarity,
  verifyAnswer,
  verifyBonusSong,
} from "@/lib/game/verify";

const CHARACTERS = {
  naruto: buildAcceptedCharacterNames("Naruto Uzumaki", ["Uzumaki Naruto", "Naruto", "うずまきナルト"]),
  eren: buildAcceptedCharacterNames("Eren Yeager", ["Eren Jaeger", "Eren Jäger", "エレン・イェーガー"]),
  killua: buildAcceptedCharacterNames("Killua Zoldyck", ["Kill", "Kil", "Evans", "キルア=ゾルディック"]),
  levi: buildAcceptedCharacterNames("Levi", ["Levi Heichou (リヴァイ兵長)", "Captain Levi", "リヴァイ"]),
  gojo: buildAcceptedCharacterNames("Satoru Gojou", ["Satoru Gojo", "五条悟"]),
  mikasa: buildAcceptedCharacterNames("Mikasa Ackerman", ["Mikasa Akerman", "ミカサ・アッカーマン"]),
  luffy: buildAcceptedCharacterNames("Luffy Monkey", ["Monkey D. Luffy", "Straw Hat Luffy", "Rubber"]),
};

describe("normalizeAnswer / compactAnswer", () => {
  it("diakritika, registr va tinish belgilarini normallashtiradi", () => {
    expect(normalizeAnswer("  Éren  JÄGER!! ")).toBe("eren jager");
    expect(normalizeAnswer("Monkey D. Luffy")).toBe("monkey d luffy");
    expect(normalizeAnswer("JoJo's Bizarre Adventure")).toBe("jojos bizarre adventure");
    expect(compactAnswer("Satoru  Gojou")).toBe("satorugojou");
  });
});

describe("trigramSimilarity / levenshteinDistance", () => {
  it("bir xil matnda 1, bo‘sh matnda 0 qaytaradi", () => {
    expect(trigramSimilarity("naruto", "naruto")).toBe(1);
    expect(trigramSimilarity("", "naruto")).toBe(0);
  });

  it("tahrir masofasini to‘g‘ri hisoblaydi", () => {
    expect(levenshteinDistance("naruto", "naruto")).toBe(0);
    expect(levenshteinDistance("naruto", "naruto".replace("u", ""))).toBe(1);
    expect(levenshteinDistance("kitten", "sitting")).toBe(3);
  });
});

describe("Qahramon ismini tekshirish — 30+ holat", () => {
  const acceptedCases: Array<[string, keyof typeof CHARACTERS]> = [
    // Aniq va registr
    ["Naruto Uzumaki", "naruto"],
    ["naruto uzumaki", "naruto"],
    ["NARUTO UZUMAKI", "naruto"],
    ["  Naruto   Uzumaki  ", "naruto"],
    // So‘z tartibi va tinish belgilari
    ["Uzumaki Naruto", "naruto"],
    ["uzumaki naruto!", "naruto"],
    ["Eren Jaeger", "eren"],
    ["Eren Jäger", "eren"],
    ["EREN JAGER", "eren"],
    ["Levi Heichou", "levi"],
    ["Captain Levi", "levi"],
    ["levi", "levi"],
    ["Satoru Gojo", "gojo"], // AniList'dagi "Gojou" ning keng tarqalgan yozilishi
    ["Gojo Satoru", "gojo"],
    ["Monkey D. Luffy", "luffy"],
    ["Luffy Monkey", "luffy"],
    ["Mikasa Ackerman", "mikasa"],
    // Imlo xatolari (bitta harf tushib qolgan / almashgan / ortiqcha)
    ["Naruto Uzmaki", "naruto"],
    ["Naruto Uzumaky", "naruto"],
    ["Naruto Uzumakii", "naruto"],
    ["Eren Yeagerr", "eren"],
    ["Eren Yeger", "eren"],
    ["Killua Zoldyk", "killua"],
    ["Killua Zoldyckk", "killua"],
    ["Satoru Gojoo", "gojo"],
    ["Satoru Goju", "gojo"],
    ["Mikasa Akerman", "mikasa"],
    ["Mikasa Ackermaan", "mikasa"],
    ["Levy Heichou", "levi"], // alt nomdagi imlo varianti
    ["Uzumaki Narutto", "naruto"],
    ["Naruto Uzomaki", "naruto"],
    ["Eren Yeagor", "eren"],
    ["Mikasa Aakerman", "mikasa"],
    ["Satoru Gojyou", "gojo"],
  ];

  it.each(acceptedCases)("qabul qiladi: %s → %s", (input, key) => {
    expect(verifyAnswer(input, CHARACTERS[key])).toBe(true);
  });

  it("noto‘g‘ri va boshqa qahramon javoblarini rad etadi", () => {
    const rejected: Array<[string, keyof typeof CHARACTERS]> = [
      ["Sasuke Uchiha", "naruto"],
      ["Naruto", "eren"],
      ["Eren", "naruto"],
      ["Mikasa", "levi"],
      ["Killua", "gojo"],
      ["Satoru", "gojo"],
      ["", "naruto"],
      ["   ", "naruto"],
      ["???", "naruto"],
      ["Naruto Uzumaki Sage", "naruto"],
      ["Levi Ackerman", "levi"],
      ["Kill", "killua"],
      ["Luffy", "luffy"],
    ];
    for (const [input, key] of rejected) {
      expect(verifyAnswer(input, CHARACTERS[key]), `${input} → ${key}`).toBe(false);
    }
  });

  it("bir so‘zli taxalluslarni faqat asosiy ism bir so‘zli bo‘lsa qabul qiladi", () => {
    expect(CHARACTERS.killua).not.toContain("kill");
    expect(CHARACTERS.levi).toContain("levi heichou");
    expect(CHARACTERS.levi).toContain("captain levi");
  });

  it("mos kelmagan javobda eng yaqin nomni qaytaradi", () => {
    const result = matchAcceptedAnswer("Naruto Uzmak", CHARACTERS.naruto);
    expect(result.matched).toBe(false);
    expect(result.candidate).toBe("naruto uzumaki");
    expect(result.score).toBeGreaterThan(0.5);
  });

  it("qisqa nomlarda faqat aniq moslik ishlaydi", () => {
    expect(areNamesEquivalent("abc", "abd")).toBe(false);
    expect(verifyAnswer("levi", CHARACTERS.levi)).toBe(true);
    expect(verifyAnswer("levy", CHARACTERS.levi)).toBe(false);
  });
});

describe("Anime nomlari uchun fuzzy tekshiruv", () => {
  const attack = buildAcceptedAnimeNames([
    "Shingeki no Kyojin",
    "Attack on Titan",
    "進撃の巨人",
    "AoT",
  ]);

  it.each([
    "Attack on Titan",
    "attack on titan",
    "Attak on Titan",
    "Attack on Titann",
    "Attack on Titan!",
    "Shingeki no Kyojin",
    "shingeki no kyojinn",
    "Titan Attack on",
  ])("qabul qiladi: %s", (input) => {
    expect(verifyAnswer(input, attack)).toBe(true);
  });

  it.each(["Attack on Mars", "One Piece", "Shingeki", "", "Titanic"])("rad etadi: %s", (input) => {
    expect(verifyAnswer(input, attack)).toBe(false);
  });

  it("qo‘shiq nomi bonusini tekshiradi", () => {
    expect(verifyBonusSong("Gurenge", "Gurenge")).toBe(true);
    expect(verifyBonusSong("gurenge!", "Gurenge")).toBe(true);
    expect(verifyBonusSong("Unravel", "Gurenge")).toBe(false);
    expect(verifyBonusSong("x", null)).toBe(false);
  });
});
