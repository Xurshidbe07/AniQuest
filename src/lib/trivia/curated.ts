import { CURATED_LORE_A } from "./curated-lore-a";
import { CURATED_LORE_B } from "./curated-lore-b";
import { CURATED_LORE_C } from "./curated-lore-c";

/**
 * Qo‘lda tekshirilgan maxsus savollar: musiqa (anisong) va syujet (plot).
 * Har bir matn uch tilda (uz/ru/en) yozilgan; anime nomi DB dagi titleRomaji bilan mos.
 */

export type TriviaLocale = "uz" | "ru" | "en";
export type LocalizedText = Record<TriviaLocale, string>;

export type CuratedSong = {
  id: string;
  /** DB dagi Anime.titleRomaji ga aynan mos bo‘lishi kerak. */
  animeRomaji: string;
  song: string;
  artist: string;
  kind: "opening" | "ending";
};

export type CuratedPlot = {
  id: string;
  animeRomaji: string;
  difficulty: number;
  question: LocalizedText;
  /** To‘rt variant; correctIndex — to‘g‘ri variant indeksi. */
  options: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
  correctIndex: number;
  explanation: LocalizedText;
};

export const CURATED_SONGS: CuratedSong[] = [
  { id: "unravel", animeRomaji: "Tokyo Ghoul", song: "Unravel", artist: "TK from Ling Tosite Sigure", kind: "opening" },
  { id: "gurenge", animeRomaji: "Kimetsu no Yaiba", song: "Gurenge", artist: "LiSA", kind: "opening" },
  { id: "guren-no-yumiya", animeRomaji: "Shingeki no Kyojin", song: "Guren no Yumiya", artist: "Linked Horizon", kind: "opening" },
  { id: "shinzou-wo-sasageyo", animeRomaji: "Shingeki no Kyojin Season 2", song: "Shinzou wo Sasageyo!", artist: "Linked Horizon", kind: "opening" },
  { id: "idol", animeRomaji: "[Oshi no Ko]", song: "Idol", artist: "YOASOBI", kind: "opening" },
  { id: "kick-back", animeRomaji: "Chainsaw Man", song: "KICK BACK", artist: "Kenshi Yonezu", kind: "opening" },
  { id: "kaikai-kitan", animeRomaji: "Jujutsu Kaisen", song: "Kaikai Kitan", artist: "Eve", kind: "opening" },
  { id: "specialz", animeRomaji: "Jujutsu Kaisen 2nd Season", song: "SPECIALZ", artist: "King Gnu", kind: "opening" },
  { id: "again", animeRomaji: "Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST", song: "Again", artist: "YUI", kind: "opening" },
  { id: "silhouette", animeRomaji: "NARUTO: Shippuuden", song: "Silhouette", artist: "KANA-BOON", kind: "opening" },
  { id: "blue-bird", animeRomaji: "NARUTO: Shippuuden", song: "Blue Bird", artist: "Ikimonogakari", kind: "opening" },
  { id: "haruka-kanata", animeRomaji: "NARUTO", song: "Haruka Kanata", artist: "Asian Kung-Fu Generation", kind: "opening" },
  { id: "crossing-field", animeRomaji: "Sword Art Online", song: "crossing field", artist: "LiSA", kind: "opening" },
  { id: "this-game", animeRomaji: "No Game No Life", song: "This game", artist: "Konomi Suzuki", kind: "opening" },
  { id: "tank", animeRomaji: "Cowboy Bebop", song: "Tank!", artist: "Seatbelts", kind: "opening" },
  { id: "cruel-angels-thesis", animeRomaji: "Shin Seiki Evangelion", song: "Zankoku na Tenshi no Thesis", artist: "Yoko Takahashi", kind: "opening" },
  { id: "renai-circulation", animeRomaji: "Bakemonogatari", song: "Renai Circulation", artist: "Kana Hanazawa", kind: "opening" },
  { id: "bling-bang-bang-born", animeRomaji: "MASHLE: Kami Shinkakusha Kouho Senbatsu Shiken-hen", song: "Bling-Bang-Bang-Born", artist: "Creepy Nuts", kind: "opening" },
  { id: "otonoke", animeRomaji: "Dandadan", song: "Otonoke", artist: "Creepy Nuts", kind: "opening" },
  { id: "akuma-no-ko", animeRomaji: "Shingeki no Kyojin: The Final Season Part 2", song: "Akuma no Ko", artist: "Ai Higuchi", kind: "ending" },
  { id: "kimi-no-shiranai", animeRomaji: "Bakemonogatari", song: "Kimi no Shiranai Monogatari", artist: "supercell", kind: "ending" },
  { id: "seishun-complex", animeRomaji: "Bocchi the Rock!", song: "Seishun Complex", artist: "Kessoku Band", kind: "opening" },
  { id: "the-world", animeRomaji: "DEATH NOTE", song: "The World", artist: "Nightmare", kind: "opening" },
  { id: "hacking-to-the-gate", animeRomaji: "Steins;Gate", song: "Hacking to the Gate", artist: "Kanako Ito", kind: "opening" },
  { id: "colors", animeRomaji: "Code Geass: Hangyaku no Lelouch R2", song: "Colors", artist: "FLOW", kind: "opening" },
  { id: "peace-sign", animeRomaji: "Boku no Hero Academia 2", song: "Peace Sign", artist: "Kenshi Yonezu", kind: "opening" },
  { id: "mixed-nuts", animeRomaji: "SPY×FAMILY", song: "Mixed Nuts", artist: "Official HIGE DANdism", kind: "opening" },
  { id: "inferno", animeRomaji: "Enen no Shouboutai", song: "Inferno", artist: "Mrs. GREEN APPLE", kind: "opening" },
];

export const CURATED_PLOTS: CuratedPlot[] = [
  {
    id: "naruto-village",
    animeRomaji: "NARUTO",
    difficulty: 1,
    question: {
      uz: "«Naruto» animening asosiy voqealari qaysi qishloqda kechadi?",
      ru: "Где происходят основные события аниме «Naruto»?",
      en: "Where do the main events of «Naruto» take place?",
    },
    options: [
      {
        uz: "Konoha (Yashirin Barglar qishlog‘i)",
        ru: "Коноха (Деревня Скрытого Листа)",
        en: "Konoha (Hidden Leaf Village)",
      },
      {
        uz: "Sunagakure (Qum qishlog‘i)",
        ru: "Сунагакурэ (Деревня Песка)",
        en: "Sunagakure (Hidden Sand Village)",
      },
      {
        uz: "Kirigakure (Tuman qishlog‘i)",
        ru: "Киригакурэ (Деревня Тумана)",
        en: "Kirigakure (Hidden Mist Village)",
      },
      {
        uz: "Iwagakure (Tosh qishlog‘i)",
        ru: "Ивагакурэ (Деревня Камня)",
        en: "Iwagakure (Hidden Stone Village)",
      },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Naruto Uzumaki Konoha — Yashirin Barglar qishlog‘ida yashaydi.",
      ru: "Наруто Узумаки живёт в Конохе — Деревне Скрытого Листа.",
      en: "Naruto Uzumaki lives in Konoha, the Hidden Leaf Village.",
    },
  },
  {
    id: "onepiece-treasure",
    animeRomaji: "ONE PIECE",
    difficulty: 1,
    question: {
      uz: "Monkey D. Luffy qanday xazinani qidirib sayohatga chiqadi?",
      ru: "Какой клад ищет Монки Д. Луффи, отправившись в путешествие?",
      en: "Which treasure does Monkey D. Luffy search for on his journey?",
    },
    options: [
      { uz: "One Piece xazinasi", ru: "Сокровище One Piece", en: "The One Piece treasure" },
      { uz: "Atlantis xazinasi", ru: "Сокровище Атлантиды", en: "The treasure of Atlantis" },
      { uz: "Falsafiy tosh", ru: "Философский камень", en: "The Philosopher's Stone" },
      { uz: "Ajdaho koptoklari", ru: "Драконьи шары", en: "The Dragon Balls" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Luffy One Piece xazinasini topish uchun Buyuk yo‘nalishga suzib chiqadi.",
      ru: "Луффи отправляется в Гранд Лайн на поиски сокровища One Piece.",
      en: "Luffy sets sail on the Grand Line to find the One Piece treasure.",
    },
  },
  {
    id: "deathnote-owner",
    animeRomaji: "DEATH NOTE",
    difficulty: 2,
    question: {
      uz: "«Death Note» animeda Yozuv daftarini birinchi bo‘lib kim topib oladi?",
      ru: "Кто первым находит тетрадь смерти в аниме «Death Note»?",
      en: "Who is the first to find the Death Note in the anime «Death Note»?",
    },
    options: [
      { uz: "Light Yagami", ru: "Лайт Ягами", en: "Light Yagami" },
      { uz: "L", ru: "L", en: "L" },
      { uz: "Ryuk", ru: "Рюк", en: "Ryuk" },
      { uz: "Near", ru: "Нир", en: "Near" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Daftar maktab hovlisiga tushadi va uni Light Yagami ko‘tarib oladi.",
      ru: "Тетрадь падает на школьный двор, и её подбирает Лайт Ягами.",
      en: "The notebook falls into a schoolyard, where Light Yagami picks it up.",
    },
  },
  {
    id: "aot-titans",
    animeRomaji: "Shingeki no Kyojin",
    difficulty: 1,
    question: {
      uz: "«Attack on Titan» animeda odamlarni yeydigan mavjudotlar nima deb ataladi?",
      ru: "Как называют существ, поедающих людей, в аниме «Attack on Titan»?",
      en: "What are the man-eating creatures called in «Attack on Titan»?",
    },
    options: [
      { uz: "Titanlar", ru: "Титаны", en: "Titans" },
      { uz: "Hollowlar", ru: "Полые", en: "Hollows" },
      { uz: "Jinlar", ru: "Демоны", en: "Demons" },
      { uz: "Ajdaholar", ru: "Драконы", en: "Dragons" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Devorlardan tashqarida yashovchi ulkan mavjudotlar — titanlar.",
      ru: "Огромные существа, живущие за стенами, называются титанами.",
      en: "The giant creatures living beyond the walls are called Titans.",
    },
  },
  {
    id: "demonslayer-role",
    animeRomaji: "Kimetsu no Yaiba",
    difficulty: 1,
    question: {
      uz: "«Demon Slayer» animeda Tanjiro qanday yo‘nalishda faoliyat yuritadi?",
      ru: "Кем становится Танджиро в аниме «Demon Slayer»?",
      en: "What role does Tanjiro take on in «Demon Slayer»?",
    },
    options: [
      { uz: "Jin ovchi (Demon Slayer)", ru: "Истребитель демонов", en: "Demon Slayer" },
      { uz: "Dengizchi", ru: "Моряк", en: "Sailor" },
      { uz: "Samuray", ru: "Самурай", en: "Samurai" },
      { uz: "Sehrgar", ru: "Волшебник", en: "Wizard" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Tanjiro opasi Nezukoni qutqarish uchun jin ovchiga aylanadi.",
      ru: "Танджиро становится истребителем демонов, чтобы спасти сестру Нэдзуко.",
      en: "Tanjiro becomes a Demon Slayer to save his sister Nezuko.",
    },
  },
  {
    id: "fma-stone",
    animeRomaji: "Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST",
    difficulty: 1,
    question: {
      uz: "«Fullmetal Alchemist: Brotherhood» animeda aka-uka Elriclar nima qidirib yo‘lga chiqadi?",
      ru: "Что ищут братья Элрик в аниме «Fullmetal Alchemist: Brotherhood»?",
      en: "What do the Elric brothers search for in «Fullmetal Alchemist: Brotherhood»?",
    },
    options: [
      { uz: "Falsafiy tosh", ru: "Философский камень", en: "The Philosopher's Stone" },
      { uz: "One Piece xazinasi", ru: "Сокровище One Piece", en: "The One Piece treasure" },
      { uz: "Ajdaho koptoklari", ru: "Драконьи шары", en: "The Dragon Balls" },
      { uz: "Abadiy hayot eliksiri", ru: "Эликсир бессмертия", en: "The elixir of life" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Ular yo‘qotilgan tanalarini qaytarish uchun Falsafiy toshni izlaydi.",
      ru: "Они ищут Философский камень, чтобы вернуть утраченные тела.",
      en: "They seek the Philosopher's Stone to restore their lost bodies.",
    },
  },
  {
    id: "jjk-sukuna",
    animeRomaji: "Jujutsu Kaisen",
    difficulty: 2,
    question: {
      uz: "«Jujutsu Kaisen» animeda Itadori qaysi la’natli mavjudotning barmog‘ini yutadi?",
      ru: "Чей проклятый палец проглатывает Итадори в аниме «Jujutsu Kaisen»?",
      en: "Whose cursed finger does Itadori swallow in «Jujutsu Kaisen»?",
    },
    options: [
      { uz: "Ryomen Sukuna", ru: "Рёмен Сукуна", en: "Ryomen Sukuna" },
      { uz: "Muzan Kibutsuji", ru: "Мудзан Кибуцуджи", en: "Muzan Kibutsuji" },
      { uz: "Orochimaru", ru: "Орочимару", en: "Orochimaru" },
      { uz: "Gilgamesh", ru: "Гильгамеш", en: "Gilgamesh" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Itadori Sukunaning barmog‘ini yutib, uning idishiga aylanadi.",
      ru: "Итадори проглатывает палец Сукуны и становится его сосудом.",
      en: "Itadori swallows Sukuna's finger and becomes his vessel.",
    },
  },
  {
    id: "csm-devil",
    animeRomaji: "Chainsaw Man",
    difficulty: 2,
    question: {
      uz: "«Chainsaw Man» animeda Denji qaysi shaytonning kuchi bilan jang qiladi?",
      ru: "Силой какого дьявола сражается Дэнджи в аниме «Chainsaw Man»?",
      en: "With the power of which devil does Denji fight in «Chainsaw Man»?",
    },
    options: [
      { uz: "Arra shaytoni", ru: "Дьявол бензопилы", en: "The Chainsaw Devil" },
      { uz: "Tulki shaytoni", ru: "Дьявол лисы", en: "The Fox Devil" },
      { uz: "Olov shaytoni", ru: "Дьявол огня", en: "The Fire Devil" },
      { uz: "Soya shaytoni", ru: "Дьявол тени", en: "The Shadow Devil" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Pochita bilan qo‘shilgach, Denji arra shaytoni kuchiga ega bo‘ladi.",
      ru: "Слившись с Почитой, Дэнджи получает силу дьявола бензопилы.",
      en: "After merging with Pochita, Denji gains the power of the Chainsaw Devil.",
    },
  },
  {
    id: "spyfamily-anya",
    animeRomaji: "SPY×FAMILY",
    difficulty: 1,
    question: {
      uz: "«SPY x FAMILY» animeda Anya qanday qobiliyatga ega?",
      ru: "Какой способностью обладает Аня в аниме «SPY x FAMILY»?",
      en: "What ability does Anya have in «SPY x FAMILY»?",
    },
    options: [
      {
        uz: "Boshqalarning fikrini o‘qiy oladi",
        ru: "Читает мысли других",
        en: "She can read others' minds",
      },
      {
        uz: "Ko‘rinmas bo‘la oladi",
        ru: "Может становиться невидимой",
        en: "She can turn invisible",
      },
      {
        uz: "Vaqtni to‘xtata oladi",
        ru: "Может останавливать время",
        en: "She can stop time",
      },
      {
        uz: "Bir joydan ikkinchi joyga sakray oladi",
        ru: "Может телепортироваться",
        en: "She can teleport",
      },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Anya telepat — u boshqalarning fikrlarini o‘qiy oladi.",
      ru: "Аня — телепат: она умеет читать мысли окружающих.",
      en: "Anya is a telepath who can read the thoughts of others.",
    },
  },
  {
    id: "tokyoghoul-kaneki",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 2,
    question: {
      uz: "«Tokyo Ghoul» animeda Ken Kaneki qanday mavjudotga aylanadi?",
      ru: "В какое существо превращается Кэн Канеки в аниме «Tokyo Ghoul»?",
      en: "What creature does Ken Kaneki become in «Tokyo Ghoul»?",
    },
    options: [
      { uz: "Bir ko‘zli gul (ghoul)", ru: "Одноглазый гуль", en: "A one-eyed ghoul" },
      { uz: "Titan", ru: "Титан", en: "A Titan" },
      { uz: "Shinigami", ru: "Синигами", en: "A Shinigami" },
      { uz: "Vampir", ru: "Вампир", en: "A vampire" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Organ transplantatsiyasidan so‘ng Kaneki yarim inson, yarim gulga aylanadi.",
      ru: "После пересадки органов Канеки становится наполовину человеком, наполовину гулем.",
      en: "After an organ transplant, Kaneki becomes half-human, half-ghoul.",
    },
  },
  {
    id: "sao-aincrad",
    animeRomaji: "Sword Art Online",
    difficulty: 2,
    question: {
      uz: "«Sword Art Online» animeda o‘yinchilar qaysi virtual olamda qamalib qoladi?",
      ru: "В каком виртуальном мире оказываются заперты игроки в аниме «Sword Art Online»?",
      en: "In which virtual world are the players trapped in «Sword Art Online»?",
    },
    options: [
      { uz: "Aincrad (SAO qal’asi)", ru: "Айнкрад (замок SAO)", en: "Aincrad (the SAO castle)" },
      { uz: "Alfheim Online", ru: "Альфхейм Онлайн", en: "Alfheim Online" },
      { uz: "Gun Gale Online", ru: "Gun Gale Online", en: "Gun Gale Online" },
      { uz: "Underworld", ru: "Подмир", en: "The Underworld" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Birinchi o‘yin SAO — Aincradning 100 qavatli qal’asida kechadi.",
      ru: "Действие первой игры SAO происходит в 100-этажном замке Айнкрад.",
      en: "The first game, SAO, takes place in the 100-floor castle of Aincrad.",
    },
  },
  {
    id: "mha-one-for-all",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 1,
    question: {
      uz: "«My Hero Academia» animeda Midoriya Izuku qanday kuchga ega bo‘ladi?",
      ru: "Какую силу получает Мидория Изуку в аниме «My Hero Academia»?",
      en: "Which power does Izuku Midoriya inherit in «My Hero Academia»?",
    },
    options: [
      { uz: "One For All", ru: "One For All", en: "One For All" },
      { uz: "All For One", ru: "All For One", en: "All For One" },
      { uz: "Bankai", ru: "Банкай", en: "Bankai" },
      { uz: "Geass", ru: "Гиасс", en: "Geass" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "All Might Izukuga One For All kuchini meros qilib beradi.",
      ru: "Всемогущий передаёт Изуку силу One For All.",
      en: "All Might passes the One For All power down to Izuku.",
    },
  },
  {
    id: "hxh-exam",
    animeRomaji: "HUNTER×HUNTER (2011)",
    difficulty: 1,
    question: {
      uz: "«Hunter x Hunter» animeda Gon qanday unvon uchun imtihon topshiradi?",
      ru: "На какое звание сдаёт экзамен Гон в аниме «Hunter x Hunter»?",
      en: "Which title is Gon trying to earn in «Hunter x Hunter»?",
    },
    options: [
      { uz: "Hunter", ru: "Охотник (Hunter)", en: "Hunter" },
      { uz: "Shinigami", ru: "Синигами", en: "Shinigami" },
      { uz: "Pirate", ru: "Пират", en: "Pirate" },
      { uz: "Alchemist", ru: "Алхимик", en: "Alchemist" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Gon otasini topish uchun Hunter imtihoniga kiradi.",
      ru: "Гон сдаёт экзамен на охотника, чтобы найти своего отца.",
      en: "Gon takes the Hunter Exam to find his father.",
    },
  },
  {
    id: "opm-workout",
    animeRomaji: "One Punch Man",
    difficulty: 1,
    question: {
      uz: "«One-Punch Man» animeda Saitama o‘z kuchini qanday mashqlar bilan oshirganini aytadi?",
      ru: "Какую тренировку Сайтама называет секретом своей силы в «One-Punch Man»?",
      en: "What workout does Saitama credit for his strength in «One-Punch Man»?",
    },
    options: [
      {
        uz: "100 ta otjimaniye, 100 ta press, 100 ta cho‘qqalash va 10 km yugurish",
        ru: "100 отжиманий, 100 пресса, 100 приседаний и 10 км бега",
        en: "100 push-ups, 100 sit-ups, 100 squats and a 10 km run",
      },
      {
        uz: "1000 ta otjimaniye va 100 km yugurish",
        ru: "1000 отжиманий и 100 км бега",
        en: "1000 push-ups and a 100 km run",
      },
      { uz: "Faqat 10 km yugurish", ru: "Только 10 км бега", en: "Just a 10 km run" },
      { uz: "Har kuni 100 ta jang", ru: "100 боёв каждый день", en: "100 fights every day" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Saitama mashhur mashqlarini har kuni takrorlaganini aytadi.",
      ru: "Сайтама рассказывает, что ежедневно выполнял эту тренировку.",
      en: "Saitama says he repeated this routine every single day.",
    },
  },
  {
    id: "frieren-race",
    animeRomaji: "Sousou no Frieren",
    difficulty: 1,
    question: {
      uz: "«Frieren: Beyond Journey’s End» animeda Frieren qanday irq vakili?",
      ru: "К какой расе относится Фрирен в аниме «Frieren: Beyond Journey’s End»?",
      en: "What race is Frieren in «Frieren: Beyond Journey’s End»?",
    },
    options: [
      { uz: "Elf", ru: "Эльф", en: "Elf" },
      { uz: "Inson", ru: "Человек", en: "Human" },
      { uz: "Mitti", ru: "Гном", en: "Dwarf" },
      { uz: "Jin", ru: "Демон", en: "Demon" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Frieren uzoq umr ko‘radigan elf sehrgaridir.",
      ru: "Фрирен — эльфийская волшебница, живущая очень долго.",
      en: "Frieren is a long-lived elven mage.",
    },
  },
  {
    id: "codegeass-geass",
    animeRomaji: "Code Geass: Hangyaku no Lelouch",
    difficulty: 2,
    question: {
      uz: "«Code Geass» animeda Lelouch qanday kuchga ega bo‘ladi?",
      ru: "Какую силу получает Лелуш в аниме «Code Geass»?",
      en: "What power does Lelouch gain in «Code Geass»?",
    },
    options: [
      { uz: "Geass", ru: "Гиасс", en: "Geass" },
      { uz: "Bankai", ru: "Банкай", en: "Bankai" },
      { uz: "Nen", ru: "Нэн", en: "Nen" },
      { uz: "Alchemy", ru: "Алхимия", en: "Alchemy" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Lelouch C.C. dan buyruq berish kuchi — Geass ni oladi.",
      ru: "Лелуш получает от C.C. силу приказывать — Гиасс.",
      en: "Lelouch receives the power of absolute command, Geass, from C.C.",
    },
  },
  ...CURATED_LORE_A,
  ...CURATED_LORE_B,
  ...CURATED_LORE_C,
];

/** Musiqa savollarida ishlatiladigan opening/ending nomlari. */
export const THEME_KIND_LABELS: Record<CuratedSong["kind"], LocalizedText> = {
  opening: { uz: "opening", ru: "опенинг", en: "opening" },
  ending: { uz: "ending", ru: "эндинг", en: "ending" },
};
