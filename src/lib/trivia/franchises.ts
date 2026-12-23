/**
 * Syujet (lore) savollari bor franshizalar.
 *
 * DB’da har bir fasl/film alohida `Anime` yozuvi bo‘lgani uchun, savollar franshiza
 * kalitiga bog‘lanadi: foydalanuvchi istalgan faslni tanlasa ham shu franshizaning
 * savollarini oladi. Faylda savollar yo‘q — uni server kodi ham import qiladi.
 */

export type Franchise = {
  /** `dedupeKey` uchun barqaror kalit: `lore:<key>:<hash>:<til>`. */
  key: string;
  /** Savol matnida va tugmalarda ko‘rsatiladigan nom. */
  title: string;
  /** DB dagi `Anime.titleRomaji` qiymatlari; birinchisi — asosiy yozuv. */
  anime: readonly string[];
};

/** Mashhurlik tartibida (tayyor kvizlar ro‘yxati ham shu tartibda chiqadi). */
export const FRANCHISES: readonly Franchise[] = [
  {
    key: "attack-on-titan",
    title: "Attack on Titan",
    anime: [
      "Shingeki no Kyojin",
      "Shingeki no Kyojin Season 2",
      "Shingeki no Kyojin Season 3",
      "Shingeki no Kyojin Season 3 Part 2",
      "Shingeki no Kyojin: The Final Season",
      "Shingeki no Kyojin: The Final Season Part 2",
      "Shingeki no Kyojin: The Final Season - Kanketsu-hen Zenpen",
      "Shingeki no Kyojin: The Final Season - Kanketsu-hen Kouhen",
      "Shingeki no Kyojin Gaiden: Kuinaki Sentaku",
      "Shingeki no Kyojin OVA",
      "Shingeki no Kyojin: LOST GIRLS",
    ],
  },
  {
    key: "demon-slayer",
    title: "Demon Slayer",
    anime: [
      "Kimetsu no Yaiba",
      "Kimetsu no Yaiba: Mugen Ressha-hen",
      "Kimetsu no Yaiba: Mugen Ressha-hen (TV)",
      "Kimetsu no Yaiba: Yuukaku-hen",
      "Kimetsu no Yaiba: Katanakaji no Sato-hen",
      "Kimetsu no Yaiba: Hashira Geiko-hen",
      "Kimetsu no Yaiba: Mugenjou-hen Movie 1 - Akaza Sairai",
    ],
  },
  {
    key: "jujutsu-kaisen",
    title: "Jujutsu Kaisen",
    anime: [
      "Jujutsu Kaisen",
      "Jujutsu Kaisen 2nd Season",
      "Jujutsu Kaisen 0",
      "Jujutsu Kaisen: Shimetsu Kaiyuu - Zenpen",
    ],
  },
  { key: "death-note", title: "Death Note", anime: ["DEATH NOTE"] },
  {
    key: "my-hero-academia",
    title: "My Hero Academia",
    anime: [
      "Boku no Hero Academia",
      "Boku no Hero Academia 2",
      "Boku no Hero Academia 3",
      "Boku no Hero Academia 4",
      "Boku no Hero Academia 5",
      "Boku no Hero Academia 6",
      "Boku no Hero Academia 7",
      "Boku no Hero Academia FINAL SEASON",
      "Boku no Hero Academia THE MOVIE: Futari no Hero",
      "Boku no Hero Academia THE MOVIE: Heroes:Rising",
      "Boku no Hero Academia THE MOVIE: World Heroes' Mission",
    ],
  },
  {
    key: "hunter-x-hunter",
    title: "Hunter x Hunter",
    anime: ["HUNTER×HUNTER (2011)", "HUNTER×HUNTER"],
  },
  {
    key: "one-punch-man",
    title: "One-Punch Man",
    anime: [
      "One Punch Man",
      "One Punch Man 2",
      "One Punch Man 3",
      "One Punch Man: Road to Hero",
      "One Punch Man OVA",
    ],
  },
  { key: "one-piece", title: "One Piece", anime: ["ONE PIECE", "ONE PIECE FILM: RED"] },
  {
    key: "tokyo-ghoul",
    title: "Tokyo Ghoul",
    anime: ["Tokyo Ghoul", "Tokyo Ghoul √A", "Tokyo Ghoul:re", "Tokyo Ghoul:re 2"],
  },
  {
    // 2003-yilgi versiya syujeti boshqacha, shuning uchun faqat Brotherhood.
    key: "fma-brotherhood",
    title: "Fullmetal Alchemist: Brotherhood",
    anime: ["Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST"],
  },
  { key: "naruto", title: "Naruto", anime: ["NARUTO", "NARUTO: Shippuuden"] },
  { key: "a-silent-voice", title: "A Silent Voice", anime: ["Koe no Katachi"] },
  {
    key: "sword-art-online",
    title: "Sword Art Online",
    anime: [
      "Sword Art Online",
      "Sword Art Online II",
      "Sword Art Online: Alicization",
      "Sword Art Online: Alicization - War of Underworld",
      "Sword Art Online: Alicization - War of Underworld Part 2",
      "Sword Art Online: Ordinal Scale",
      "Sword Art Online: Extra Edition",
      "Sword Art Online: Progressive - Hoshinaki Yoru no Aria",
    ],
  },
  { key: "your-name", title: "Your Name", anime: ["Kimi no Na wa."] },
  { key: "chainsaw-man", title: "Chainsaw Man", anime: ["Chainsaw Man", "Chainsaw Man: Reze-hen"] },
  {
    key: "promised-neverland",
    title: "The Promised Neverland",
    anime: ["Yakusoku no Neverland", "Yakusoku no Neverland 2"],
  },
  {
    key: "re-zero",
    title: "Re:Zero",
    anime: [
      "Re:Zero kara Hajimeru Isekai Seikatsu",
      "Re:Zero kara Hajimeru Isekai Seikatsu 2nd Season",
      "Re:Zero kara Hajimeru Isekai Seikatsu 2nd Season Part 2",
      "Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season",
      "Re:Zero kara Hajimeru Isekai Seikatsu 4th Season",
      "Re:Zero kara Hajimeru Isekai Seikatsu OVA",
    ],
  },
  {
    key: "mob-psycho-100",
    title: "Mob Psycho 100",
    anime: ["Mob Psycho 100", "Mob Psycho 100 II", "Mob Psycho 100 III"],
  },
  {
    key: "assassination-classroom",
    title: "Assassination Classroom",
    anime: ["Ansatsu Kyoushitsu", "Ansatsu Kyoushitsu 2nd Season"],
  },
  {
    key: "black-clover",
    title: "Black Clover",
    anime: ["Black Clover", "Black Clover 2nd Season", "Black Clover: Mahou Tei no Ken"],
  },
  {
    key: "steins-gate",
    title: "Steins;Gate",
    anime: [
      "Steins;Gate",
      "Steins;Gate 0",
      "Steins;Gate: Fuka Ryouiki no Déjà vu",
      "Steins;Gate: Oukoubakko no Poriomania",
      "Steins;Gate: Kyoukaimenjou no Missing Link - Divide By Zero",
    ],
  },
  {
    key: "haikyu",
    title: "Haikyu!!",
    anime: [
      "Haikyuu!!",
      "Haikyuu!! 2nd Season",
      "Haikyuu!!: Karasuno Koukou VS Shiratorizawa Gakuen Koukou",
      "Haikyuu!! TO THE TOP",
      "Haikyuu!! TO THE TOP 2",
      "Haikyuu!! Riku VS Kuu",
      "Haikyuu!!: Gomi Suteba no Kessen",
    ],
  },
  {
    key: "spy-x-family",
    title: "SPY x FAMILY",
    anime: [
      "SPY×FAMILY",
      "SPY×FAMILY Part 2",
      "SPY×FAMILY Season 2",
      "SPY×FAMILY Season 3",
      "SPY×FAMILY CODE: White",
    ],
  },
  {
    key: "dr-stone",
    title: "Dr. STONE",
    anime: [
      "Dr. STONE",
      "Dr. STONE: STONE WARS",
      "Dr. STONE: NEW WORLD",
      "Dr. STONE: NEW WORLD Part 2",
      "Dr. STONE: Ryuusui",
      "Dr. STONE: SCIENCE FUTURE",
      "Dr. STONE: SCIENCE FUTURE Part 2",
      "Dr. STONE: SCIENCE FUTURE Part 3",
    ],
  },
  { key: "vinland-saga", title: "Vinland Saga", anime: ["VINLAND SAGA", "VINLAND SAGA SEASON 2"] },
  {
    key: "bleach",
    title: "Bleach",
    anime: [
      "BLEACH",
      "BLEACH: Sennen Kessen-hen",
      "BLEACH: Sennen Kessen-hen - Ketsubetsu-tan",
      "BLEACH: Sennen Kessen-hen - Soukoku-tan",
      "BLEACH: Sennen Kessen-hen - Kashin-tan",
    ],
  },
  {
    key: "konosuba",
    title: "KonoSuba",
    anime: [
      "Kono Subarashii Sekai ni Shukufuku wo!",
      "Kono Subarashii Sekai ni Shukufuku wo! 2",
      "Kono Subarashii Sekai ni Shukufuku wo! 3",
      "Kono Subarashii Sekai ni Shukufuku wo! Kurenai Densetsu",
      "Kono Subarashii Sekai ni Bakuen wo!",
      "Kono Subarashii Sekai ni Shukufuku wo!: Kono Subarashii Choker ni Shukufuku wo!",
      "Kono Subarashii Sekai ni Shukufuku wo! 2: Kono Subarashii Geijutsu ni Shukufuku wo!",
    ],
  },
  {
    key: "code-geass",
    title: "Code Geass",
    anime: [
      "Code Geass: Hangyaku no Lelouch",
      "Code Geass: Hangyaku no Lelouch R2",
      "Code Geass: Fukkatsu no Lelouch",
    ],
  },
  {
    key: "evangelion",
    title: "Neon Genesis Evangelion",
    anime: [
      "Shin Seiki Evangelion",
      "Shin Seiki Evangelion Movie: Air / Magokoro wo, Kimi ni",
      "Evangelion Shin Movie: Jo",
      "Evangelion Shin Movie: Ha",
      "Evangelion Shin Movie: Kyuu",
      "Shin Evangelion Movie:||",
    ],
  },
  { key: "frieren", title: "Frieren", anime: ["Sousou no Frieren", "Sousou no Frieren 2nd Season"] },
  {
    key: "jojo",
    title: "JoJo's Bizarre Adventure",
    anime: [
      "JoJo no Kimyou na Bouken (TV)",
      "JoJo no Kimyou na Bouken: Stardust Crusaders",
      "JoJo no Kimyou na Bouken: Stardust Crusaders - Egypt-hen",
      "JoJo no Kimyou na Bouken: Diamond wa Kudakenai",
      "JoJo no Kimyou na Bouken: Ougon no Kaze",
      "JoJo no Kimyou na Bouken: Stone Ocean",
      "JoJo no Kimyou na Bouken: Stone Ocean Part 2",
    ],
  },
  { key: "spirited-away", title: "Spirited Away", anime: ["Sen to Chihiro no Kamikakushi"] },
  {
    key: "solo-leveling",
    title: "Solo Leveling",
    anime: ["Ore dake Level Up na Ken", "Ore dake Level Up na Ken: Season 2 - Arise from the Shadow"],
  },
  {
    key: "tokyo-revengers",
    title: "Tokyo Revengers",
    anime: ["Tokyo Revengers", "Tokyo Revengers: Seiya Kessen-hen", "Tokyo Revengers: Tenjiku-hen"],
  },
  {
    key: "fairy-tail",
    title: "Fairy Tail",
    anime: ["FAIRY TAIL", "FAIRY TAIL (2014)", "FAIRY TAIL (2018)"],
  },
  {
    key: "dragon-ball",
    title: "Dragon Ball",
    anime: ["Dragon Ball Z", "Dragon Ball", "Dragon Ball Super", "Dragon Ball Kai", "Dragon Ball Super: Broly", "Dragon Ball GT"],
  },
];

const BY_ROMAJI = new Map(
  FRANCHISES.flatMap((franchise) => franchise.anime.map((title) => [title, franchise] as const)),
);

export function findFranchise(titleRomaji: string): Franchise | undefined {
  return BY_ROMAJI.get(titleRomaji);
}

/** Franshizaning barcha syujet savollari shu prefiks bilan boshlanadi. */
export function lorePrefix(franchiseKey: string): string {
  return `lore:${franchiseKey}:`;
}
