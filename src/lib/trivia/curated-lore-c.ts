import type { CuratedPlot } from "./curated";

/**
 * animequiz.net uslubidagi qo‘shimcha anime ichidagi savollar (3-qism):
 * Naruto, Jujutsu Kaisen, Attack on Titan, Death Note, Demon Slayer, One Piece,
 * Dragon Ball, Solo Leveling, Dandadan, Sakamoto Days, FMAB, Hunter x Hunter, SPY×FAMILY.
 */
export const CURATED_LORE_C: CuratedPlot[] = [
  /* ── Naruto ───────────────────────────────────────────────────────────── */
  {
    id: "naruto-hokage-rock",
    animeRomaji: "NARUTO",
    difficulty: 1,
    question: {
      uz: "«Naruto» animeda Konoha qishlog‘i ustidagi qoyaga kimlarning tosh yuzlari o‘yib ishlangan?",
      ru: "Чьи каменные лица высечены в скале над Деревней Скрытого Листа в «Naruto»?",
      en: "What are the stone faces carved into the mountain overlooking the Hidden Leaf Village in «Naruto»?",
    },
    options: [
      { uz: "Hokagelar yuzlari", ru: "Лица Хокагэ", en: "The Hokage faces" },
      { uz: "Sanninlar", ru: "Саннины", en: "The Sannin" },
      { uz: "Anbu sardorlari", ru: "Капитаны Анбу", en: "The Anbu captains" },
      { uz: "Urug‘ boshliqlari", ru: "Главы кланов", en: "The clan leaders" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Hokage qoyasida qishloqni boshqargan Hokagelarning haykallari o‘yib ishlangan.",
      ru: "На Скале Хокагэ высечены портреты правителей Конохи — Хокагэ.",
      en: "The Hokage Rock bears the carved faces of the village's leaders, the Hokage.",
    },
  },
  {
    id: "naruto-sannin-trio",
    animeRomaji: "NARUTO",
    difficulty: 3,
    question: {
      uz: "«Naruto»da qaysi uchta ninja «Afsonaviy Sanninlar» nomi bilan tanilgan?",
      ru: "Какие три ниндзя известны как «Легендарные Саннины» в «Naruto»?",
      en: "Which three ninja are known as the Legendary Sannin in «Naruto»?",
    },
    options: [
      { uz: "Jiraiya, Tsunade va Orochimaru", ru: "Дзирайя, Цунадэ и Оротимару", en: "Jiraiya, Tsunade, and Orochimaru" },
      { uz: "Kakashi, Guy va Asuma", ru: "Какаси, Гай и Асума", en: "Kakashi, Guy, and Asuma" },
      { uz: "Hashirama, Tobirama va Hiruzen", ru: "Хасирама, Тобирама и Хирудзэн", en: "Hashirama, Tobirama, and Hiruzen" },
      { uz: "Minato, Kushina va Fugaku", ru: "Минато, Кусина и Фугаку", en: "Minato, Kushina, and Fugaku" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Uchala shogird ham 3-Hokage Hiruzen Sarutobining qo‘l ostida tarbiyalangan.",
      ru: "Все трое были учениками Третьего Хокагэ Хирудзэна Сарутоби.",
      en: "All three were students of the Third Hokage, Hiruzen Sarutobi.",
    },
  },
  {
    id: "naruto-white-fang",
    animeRomaji: "NARUTO",
    difficulty: 5,
    question: {
      uz: "«Naruto»da Kakashi Hatakening otasi Sakumoning mashhur laqabi nima edi?",
      ru: "Какое прозвище носил отец Какаси Сакумо Хатакэ в «Naruto»?",
      en: "What was Kakashi's father's nickname in «Naruto»?",
    },
    options: [
      { uz: "Oq tish (The White Fang)", ru: "Белый Клык (The White Fang)", en: "The White Fang" },
      { uz: "Sariq chaqmoq", ru: "Жёлтая Молния", en: "The Yellow Flash" },
      { uz: "Nusxa ko‘chiruvchi ninja", ru: "Копирующий ниндзя", en: "The Copy Ninja" },
      { uz: "Professor", ru: "Профессор", en: "The Professor" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Sakumo Hatake «Konohaning Oq Tishi» nomi bilan mashhur buyuk shinobi bo‘lgan.",
      ru: "Сакумо Хатакэ прославился под именем «Белый Клык Конохи».",
      en: "Sakumo Hatake was renowned as the White Fang of the Leaf.",
    },
  },
  {
    id: "naruto-masked-man",
    animeRomaji: "NARUTO: Shippuuden",
    difficulty: 5,
    question: {
      uz: "«Naruto»da Naruto tug‘ilgan kecha To‘qqiz dumli tulki bilan Konohaga hujum qilgan niqobli odamning haqiqiy ismi kim edi?",
      ru: "Как по-настоящему звали человека в маске, напавшего на Коноху с Девятихвостым в ночь рождения Наруто?",
      en: "What is the real name of the masked man who attacked Konoha with the Nine-Tails on the night of Naruto's birth?",
    },
    options: [
      { uz: "Obito Uchiha", ru: "Обито Утиха", en: "Obito Uchiha" },
      { uz: "Madara Uchiha", ru: "Мадара Утиха", en: "Madara Uchiha" },
      { uz: "Zetsu", ru: "Дзэцу", en: "Zetsu" },
      { uz: "Danzo Shimura", ru: "Дандзо Симура", en: "Danzo Shimura" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Niqob ostida Madara nomidan harakat qilgan odam aslida Kakashining sobiq jamoadoshi Obito Uchiha bo‘lgan.",
      ru: "Под маской, выдавая себя за Мадару, скрывался бывший товарищ Какаси — Обито Утиха.",
      en: "The masked man posing as Madara was Kakashi's former teammate, Obito Uchiha.",
    },
  },

  /* ── Jujutsu Kaisen ───────────────────────────────────────────────────── */
  {
    id: "jjk-nanami-grade",
    animeRomaji: "Jujutsu Kaisen",
    difficulty: 3,
    question: {
      uz: "«Jujutsu Kaisen»da Kento Nanami qaysi darajadagi sehrgar (sorcerer) hisoblanadi?",
      ru: "Какой ранг шамана у Кэнто Нанами в «Jujutsu Kaisen»?",
      en: "What grade sorcerer is Nanami Kento in «Jujutsu Kaisen»?",
    },
    options: [
      { uz: "1-daraja (Grade 1)", ru: "1-й уровень (Grade 1)", en: "Grade 1" },
      { uz: "Maxsus daraja (Special Grade)", ru: "Особый уровень", en: "Special Grade" },
      { uz: "Yarim 1-daraja (Semi-Grade 1)", ru: "Полу-1-й уровень", en: "Semi-Grade 1" },
      { uz: "2-daraja (Grade 2)", ru: "2-й уровень", en: "Grade 2" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Kento Nanami — 7:3 nisbatli texnikasi bilan mashhur bo‘lgan 1-darajali jujutsu sehrgari.",
      ru: "Кэнто Нанами — опытный шаман 1-го уровня, владеющий техникой пропорции 7:3.",
      en: "Kento Nanami is a veteran Grade 1 jujutsu sorcerer.",
    },
  },
  {
    id: "jjk-megumi-sister",
    animeRomaji: "Jujutsu Kaisen",
    difficulty: 3,
    question: {
      uz: "«Jujutsu Kaisen»da Megumi Fushiguroning katta o‘gay opasining ismi nima?",
      ru: "Как зовут старшую сводную сестру Мэгуми Фусигуро в «Jujutsu Kaisen»?",
      en: "What is the name of Megumi Fushiguro's older step-sister in «Jujutsu Kaisen»?",
    },
    options: [
      { uz: "Tsumiki Fushiguro", ru: "Цумики Фусигуро", en: "Tsumiki Fushiguro" },
      { uz: "Maki Zenin", ru: "Маки Дзэнин", en: "Maki Zenin" },
      { uz: "Mai Zenin", ru: "Маи Дзэнин", en: "Mai Zenin" },
      { uz: "Utahime Iori", ru: "Утахимэ Иори", en: "Utahime Iori" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Megumi katta o‘gay opasi Tsumikini qutqarish va himoya qilish uchun jujutsu sehrgari bo‘lib ishlaydi.",
      ru: "Мэгуми стал шаманом во многом ради защиты и спасения своей сводной сестры Цумики.",
      en: "Megumi deeply cares for his older step-sister Tsumiki, who was placed under a curse.",
    },
  },
  {
    id: "jjk-jogo-volcano",
    animeRomaji: "Jujutsu Kaisen",
    difficulty: 4,
    question: {
      uz: "«Jujutsu Kaisen»da boshi vulqonga o‘xshash maxsus darajadagi la’natli ruh qaysi?",
      ru: "У какого проклятого духа особого уровня голова напоминает вулкан в «Jujutsu Kaisen»?",
      en: "Which special grade cursed spirit has a head shaped like a volcano in «Jujutsu Kaisen»?",
    },
    options: [
      { uz: "Jogo", ru: "Дзёго (Jogo)", en: "Jogo" },
      { uz: "Hanami", ru: "Ханами", en: "Hanami" },
      { uz: "Dagon", ru: "Дагон", en: "Dagon" },
      { uz: "Mahito", ru: "Махито", en: "Mahito" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Jogo — yer va olovdan tug‘ilgan la’natli ruh; uning boshidan lava va olov otilib chiqadi.",
      ru: "Дзёго — проклятие, рождённое из страха перед землёй и огнём, с головой в виде вулкана.",
      en: "Jogo is born from humanity's fear of the earth and volcanoes.",
    },
  },
  {
    id: "jjk-gojo-red-blue",
    animeRomaji: "Jujutsu Kaisen",
    difficulty: 4,
    question: {
      uz: "«Jujutsu Kaisen»da Gojoning Limitless texnikasidagi tortish va itarish kuchlari nima deb ataladi?",
      ru: "Как называются две техники в «Безграничности» Годжо — притяжение и отталкивание в «Jujutsu Kaisen»?",
      en: "What are the names of the two offensive techniques within Gojo's Limitless: attraction and repulsion?",
    },
    options: [
      { uz: "Ko‘k va Qizil (Blue & Red)", ru: "Синий и Красный (Blue & Red)", en: "Blue and Red" },
      { uz: "Oq va Qora", ru: "Белый и Чёрный", en: "White and Black" },
      { uz: "Yashil va Sariq", ru: "Зелёный и Жёлтый", en: "Green and Yellow" },
      { uz: "Olov va Muz", ru: "Огонь и Лёд", en: "Fire and Ice" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Ko‘k (Blue) ob’ektlarni tortadi, Qizil (Red) itaradi; ularning qo‘shilishi esa Binafsha (Hollow Purple)ni beradi.",
      ru: "Синий притягивает, Красный отталкивает, а их слияние создаёт Пурпурный (Hollow Purple).",
      en: "Blue attracts and Red repels; combining both creates Hollow Purple.",
    },
  },

  /* ── Attack on Titan ──────────────────────────────────────────────────── */
  {
    id: "aot-historia-alias",
    animeRomaji: "Shingeki no Kyojin",
    difficulty: 3,
    question: {
      uz: "«Attack on Titan»da Historia Reiss armiyaga qo‘shilganda qaysi soxta ism bilan yurgan?",
      ru: "Под каким вымышленным именем Хистория Рейсс изначально вступила в армию в «Attack on Titan»?",
      en: "What is Historia Reiss's fake identity when she first joins the military in «Attack on Titan»?",
    },
    options: [
      { uz: "Christa Lenz", ru: "Криста Ленц", en: "Christa Lenz" },
      { uz: "Frieda Reiss", ru: "Фрида Рейсс", en: "Frieda Reiss" },
      { uz: "Ymir", ru: "Имир", en: "Ymir" },
      { uz: "Alma", ru: "Альма", en: "Alma" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Qirollik oilasi sirini yashirish uchun Historia uzoq vaqt «Christa Lenz» nomi bilan yashagan.",
      ru: "Скрывая своё королевское происхождение, Хистория использовала имя Криста Ленц.",
      en: "To hide her royal bloodline, Historia joined the 104th Cadet Corps as Christa Lenz.",
    },
  },
  {
    id: "aot-kruger-owl",
    animeRomaji: "Shingeki no Kyojin",
    difficulty: 5,
    question: {
      uz: "«Attack on Titan»da Grisha Yeagerdan oldin Hujumchi titanning egasi («Boyqush») kim edi?",
      ru: "Кто был предыдущим носителем Атакующего титана до Гриши Йегера в «Attack on Titan»?",
      en: "Who was the previous holder of the Attack Titan before Grisha Yeager in «Attack on Titan»?",
    },
    options: [
      { uz: "Eren Kruger", ru: "Эрен Крюгер", en: "Eren Kruger" },
      { uz: "Tom Ksaver", ru: "Том Ксавер", en: "Tom Ksaver" },
      { uz: "Uri Reiss", ru: "Ури Рейсс", en: "Uri Reiss" },
      { uz: "Ymir Fritz", ru: "Имир Фриц", en: "Ymir Fritz" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Marleyda «Boyqush» (The Owl) nomi bilan ishlagan Eren Kruger o‘z kuchini Grishaga topshirgan.",
      ru: "Эрен Крюгер, известный как «Сова», передал силу Атакующего титана Грише Йегеру.",
      en: "Eren Kruger, known as the Owl, passed the Attack Titan to Grisha Yeager.",
    },
  },
  {
    id: "aot-theo-magath",
    animeRomaji: "Shingeki no Kyojin",
    difficulty: 5,
    question: {
      uz: "«Attack on Titan»da Marleyning Reiner va boshqa jangchi nomzodlarini tayyorlagan zobiti kim?",
      ru: "Как звали марлийского офицера, обучавшего кандидатов в Воины (включая Райнера) в «Attack on Titan»?",
      en: "What is the name of the Marleyan officer who mentored the Warrior candidates including Reiner?",
    },
    options: [
      { uz: "Theo Magath", ru: "Тео Магат", en: "Theo Magath" },
      { uz: "Calvi", ru: "Кальви", en: "Calvi" },
      { uz: "Koslow", ru: "Кослоу", en: "Koslow" },
      { uz: "Gross", ru: "Гросс", en: "Gross" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Theo Magath Marley armiyasida jangchi nomzodlariga rahbarlik qilgan va keyinchalik general bo‘lgan.",
      ru: "Тео Магат был командиром отряда Воинов Марлии, а позже возглавил её армию.",
      en: "Theo Magath trained Marley's Warrior candidates and later became commander of Marley's military.",
    },
  },
  {
    id: "aot-karl-fritz",
    animeRomaji: "Shingeki no Kyojin",
    difficulty: 5,
    question: {
      uz: "«Attack on Titan»da Asoschi titan orqali urushdan voz kechish qasamini bergan Eldiya qiroli kim?",
      ru: "Как звали короля, давшего клятву отказа от войны с помощью титана Прародителя в «Attack on Titan»?",
      en: "What is the name of the king who made a vow to renounce war using the Founding Titan in «Attack on Titan»?",
    },
    options: [
      { uz: "Qirol Karl Fritz", ru: "Король Карл Фриц", en: "King Karl Fritz" },
      { uz: "Qirol Rod Reiss", ru: "Король Род Рейсс", en: "King Rod Reiss" },
      { uz: "Qirol Uri Reiss", ru: "Король Ури Рейсс", en: "King Uri Reiss" },
      { uz: "Qirol Zeke Fritz", ru: "Король Зик Фриц", en: "King Zeke Fritz" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "145-qirol Karl Fritz devorlarni qurib, Paradis orolida urushdan voz kechish qasamini qoldirgan.",
      ru: "145-й король Карл Фриц возвёл стены на Парадизе и дал клятву отказа от войны.",
      en: "The 145th King, Karl Fritz, erected the Walls and bound his royal descendants to renounce war.",
    },
  },

  /* ── Death Note ───────────────────────────────────────────────────────── */
  {
    id: "dn-watari-caretaker",
    animeRomaji: "DEATH NOTE",
    difficulty: 3,
    question: {
      uz: "«Death Note»da Lni tarbiyalagan va unga yordam berib yuradigan keksa yordamchisining taxallusi nima?",
      ru: "Какой псевдоним носил пожилой наставник и помощник L в «Death Note»?",
      en: "Who is L's elderly handler and caretaker who raised him in «Death Note»?",
    },
    options: [
      { uz: "Watari", ru: "Ватари", en: "Watari" },
      { uz: "Roger Ruvie", ru: "Роджер Руви", en: "Roger Ruvie" },
      { uz: "Aizawa", ru: "Айдзава", en: "Aizawa" },
      { uz: "Mogi", ru: "Моги", en: "Mogi" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Watari (Quillsh Wammy) — Lning yagona bevosita bog‘lovchisi va Wammy’s House asoschisi.",
      ru: "Ватари (Куиллш Вамми) — единственный человек, знавший L с детства и основавший приют Wammy's House.",
      en: "Watari (Quillsh Wammy) raised L and acted as his sole point of contact.",
    },
  },
  {
    id: "dn-gelus-sacrifice",
    animeRomaji: "DEATH NOTE",
    difficulty: 5,
    question: {
      uz: "«Death Note»da yosh Misa Amaneni hujumchidan qutqarib o‘lgan va daftarini qoldirgan shinigami kim?",
      ru: "Какой синигами погиб, спасая юную Мису Аманэ от маньяка, оставив ей тетрадь смерти?",
      en: "Which Shinigami dies saving a young Misa Amane from her stalker, leaving behind the notebook she later owns?",
    },
    options: [
      { uz: "Gelus", ru: "Джелус (Gelus)", en: "Gelus" },
      { uz: "Ryuk", ru: "Рюк", en: "Ryuk" },
      { uz: "Sidoh", ru: "Сидо", en: "Sidoh" },
      { uz: "Rem", ru: "Рэм", en: "Rem" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Gelus Misaning hayotini saqlash uchun hujumchining ismini yozib o‘ladi; Rem esa uning daftarini Misaga beradi.",
      ru: "Джелус пожертвовал собой ради Мисы, а Рэм передала его тетрадь девушке.",
      en: "Gelus died saving Misa, and Rem delivered his Death Note to her.",
    },
  },

  /* ── Demon Slayer ─────────────────────────────────────────────────────── */
  {
    id: "ds-enmu-train",
    animeRomaji: "Kimetsu no Yaiba",
    difficulty: 3,
    question: {
      uz: "«Demon Slayer»da Mugen poyezdini tush sehri bilan boshqargan jinning ismi nima?",
      ru: "Как звали демона, захватившего поезд «Бесконечный» с помощью магии снов в «Demon Slayer»?",
      en: "What is the name of the demon who controls the Mugen Train using his Blood Demon Art?",
    },
    options: [
      { uz: "Enmu", ru: "Энму", en: "Enmu" },
      { uz: "Rui", ru: "Руи", en: "Rui" },
      { uz: "Kyogai", ru: "Кёгай", en: "Kyogai" },
      { uz: "Daki", ru: "Даки", en: "Daki" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Pastki 1-oy (Lower Rank One) jini Enmu yo‘lovchilarni chuqur uyquga tushirib hujum qiladi.",
      ru: "Энму — Первая низшая луна, усыпляющая пассажиров поезда.",
      en: "Enmu, Lower Rank One of the Twelve Kizuki, trapped passengers inside dreams.",
    },
  },
  {
    id: "ds-kagaya-leader",
    animeRomaji: "Kimetsu no Yaiba",
    difficulty: 4,
    question: {
      uz: "«Demon Slayer»da Jin ovchilar korpusining boshlig‘i (Ustoz / Oyakata-sama) kim?",
      ru: "Как зовут главу Корпуса истребителей демонов в «Demon Slayer»?",
      en: "What is the name of the leader of the Demon Slayer Corps?",
    },
    options: [
      { uz: "Kagaya Ubuyashiki", ru: "Кагая Убуясики", en: "Kagaya Ubuyashiki" },
      { uz: "Sakonji Urokodaki", ru: "Саконджи Урокодаки", en: "Sakonji Urokodaki" },
      { uz: "Tengen Uzui", ru: "Тэнгэн Удзуй", en: "Tengen Uzui" },
      { uz: "Gyomei Himejima", ru: "Гёмэй Химэдзима", en: "Gyomei Himejima" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Kagaya Ubuyashiki — Ubuyashiki oilasining 97-rahbari va barcha Hashiralar hurmat qiladigan boshliq.",
      ru: "Кагая Убуясики — 97-й лидер Корпуса, почитаемый всеми Столпами.",
      en: "Kagaya Ubuyashiki is the 97th leader of the Demon Slayer Corps.",
    },
  },
  {
    id: "ds-tengen-wives",
    animeRomaji: "Kimetsu no Yaiba",
    difficulty: 4,
    question: {
      uz: "«Demon Slayer»da Tovush Hashirasi Tengen Uzuining nechta rafiqasi bor?",
      ru: "Сколько жён у Столпа Звука Тэнгэна Удзуя в «Demon Slayer»?",
      en: "How many wives does Tengen Uzui have in «Demon Slayer»?",
    },
    options: [
      { uz: "3 ta", ru: "3", en: "3" },
      { uz: "1 ta", ru: "1", en: "1" },
      { uz: "2 ta", ru: "2", en: "2" },
      { uz: "4 ta", ru: "4", en: "4" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Tengen Uzuining uchta rafiqasi (kunoichi) bor: Hinatsuru, Makio va Suma.",
      ru: "У Тэнгэна три жены-куноити: Хинацуру, Макио и Сума.",
      en: "Tengen Uzui has three wives: Hinatsuru, Makio, and Suma.",
    },
  },

  /* ── One Piece ────────────────────────────────────────────────────────── */
  {
    id: "op-first-crewmate",
    animeRomaji: "ONE PIECE",
    difficulty: 1,
    question: {
      uz: "«One Piece»da Luffyning jamoasiga birinchi bo‘lib qo‘shilgan a’zo kim?",
      ru: "Кто первым присоединился к команде Луффи в «One Piece»?",
      en: "Who is the first crew member to join Luffy in «One Piece»?",
    },
    options: [
      { uz: "Roronoa Zoro", ru: "Ророноа Зоро", en: "Roronoa Zoro" },
      { uz: "Nami", ru: "Нами", en: "Nami" },
      { uz: "Sanji", ru: "Санджи", en: "Sanji" },
      { uz: "Usopp", ru: "Усопп", en: "Usopp" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Luffy qilichboz Roronoa Zoroni Shells shahrida qutqarib, birinchi hamrohi qilib oladi.",
      ru: "Первым накама Луффи стал охотник на пиратов и мечник Ророноа Зоро.",
      en: "Swordsman Roronoa Zoro was the very first member to join the Straw Hat Pirates.",
    },
  },
  {
    id: "op-franky-sunny",
    animeRomaji: "ONE PIECE",
    difficulty: 3,
    question: {
      uz: "«One Piece»da Thousand Sunny kemasini qurgan kema ustasi kim?",
      ru: "Как зовут корабельного плотника, построившего «Таузенд Санни» в «One Piece»?",
      en: "What is the name of the shipwright who built the Thousand Sunny in «One Piece»?",
    },
    options: [
      { uz: "Franky", ru: "Фрэнки", en: "Franky" },
      { uz: "Tom", ru: "Том", en: "Tom" },
      { uz: "Iceburg", ru: "Айсберг", en: "Iceburg" },
      { uz: "Kaku", ru: "Каку", en: "Kaku" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Kiborg Franky qimmatbaho Adam yog‘ochidan Thousand Sunny kemasini qurib, jamoaga qo‘shiladi.",
      ru: "Фрэнки построил «Таузенд Санни» из древесины сокровища Адама.",
      en: "Franky constructed the Thousand Sunny from Treasure Tree Adam wood.",
    },
  },
  {
    id: "op-revolutionary-leader",
    animeRomaji: "ONE PIECE",
    difficulty: 3,
    question: {
      uz: "«One Piece»da Inqilobiy armiya (Revolutionary Army) yetakchisi kim?",
      ru: "Кто возглавляет Революционную армию в «One Piece»?",
      en: "Who is the leader of the Revolutionary Army in «One Piece»?",
    },
    options: [
      { uz: "Monkey D. Dragon", ru: "Монки Д. Драгон", en: "Monkey D. Dragon" },
      { uz: "Monkey D. Garp", ru: "Монки Д. Гарп", en: "Monkey D. Garp" },
      { uz: "Sabo", ru: "Сабо", en: "Sabo" },
      { uz: "Ivankov", ru: "Иванков", en: "Ivankov" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Luffyning otasi Monkey D. Dragon — Dunyo hukumatiga qarshi Inqilobiy armiyaning bosh qo‘mondoni.",
      ru: "Отец Луффи, Монки Д. Драгон, возглавляет Революционную армию.",
      en: "Luffy's father, Monkey D. Dragon, leads the Revolutionary Army.",
    },
  },
  {
    id: "op-whitebeard-name",
    animeRomaji: "ONE PIECE",
    difficulty: 4,
    question: {
      uz: "«One Piece»da Oqsoqol (Whitebeard) nomi bilan mashhur qaroqchining haqiqiy ismi nima?",
      ru: "Какое настоящее имя пирата по прозвищу Белоус (Whitebeard) в «One Piece»?",
      en: "What is the real name of the pirate known as Whitebeard in «One Piece»?",
    },
    options: [
      { uz: "Edward Newgate", ru: "Эдвард Ньюгейт", en: "Edward Newgate" },
      { uz: "Marshall D. Teach", ru: "Маршалл Д. Тич", en: "Marshall D. Teach" },
      { uz: "Rocks D. Xebec", ru: "Рокс Д. Шебек", en: "Rocks D. Xebec" },
      { uz: "Silvers Rayleigh", ru: "Сильверс Рэйли", en: "Silvers Rayleigh" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Whitebeardning asl ismi Edward Newgate; Marshall D. Teach esa Blackbeard.",
      ru: "Настоящее имя Белоуса — Эдвард Ньюгейт, а Тич — это Чёрная Борода.",
      en: "Whitebeard's real name is Edward Newgate, while Marshall D. Teach is Blackbeard.",
    },
  },
  {
    id: "op-marineford-admirals",
    animeRomaji: "ONE PIECE",
    difficulty: 5,
    question: {
      uz: "«One Piece»da Marineford urushi paytida uchta Admiral kimlar edi?",
      ru: "Какие три Адмирала сражались в войне при Маринфорде в «One Piece»?",
      en: "Who were the three Admirals during the Marineford War in «One Piece»?",
    },
    options: [
      { uz: "Aokiji, Kizaru va Akainu", ru: "Аокидзи, Кидзару и Акаину", en: "Aokiji, Kizaru, and Akainu" },
      { uz: "Fujitora, Ryokugyu va Kizaru", ru: "Фудзитора, Рёкугю и Кидзару", en: "Fujitora, Ryokugyu, and Kizaru" },
      { uz: "Sengoku, Garp va Akainu", ru: "Сэнгоку, Гарп и Акаину", en: "Sengoku, Garp, and Akainu" },
      { uz: "Akainu, Fujitora va Aokiji", ru: "Акаину, Фудзитора и Аокидзи", en: "Akainu, Fujitora, and Aokiji" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Marineford urushida Flotning uchta admirali Aokiji (muz), Kizaru (yorug‘lik) va Akainu (magma) bo‘lgan.",
      ru: "Во время войны при Маринфорде адмиралами были Аокидзи, Кидзару и Акаину.",
      en: "The three Marineford Admirals were Aokiji, Kizaru, and Akainu.",
    },
  },

  /* ── Solo Leveling / Dandadan / Sakamoto Days / Dragon Ball ───────────── */
  {
    id: "sl-protagonist",
    animeRomaji: "Ore dake Level Up na Ken",
    difficulty: 1,
    question: {
      uz: "«Solo Leveling» animening bosh qahramoni — E-darajali ovchining ismi nima?",
      ru: "Как зовут главного героя аниме «Solo Leveling»?",
      en: "What is the name of the main protagonist of «Solo Leveling»?",
    },
    options: [
      { uz: "Sung Jinwoo", ru: "Сон Джину (Sung Jinwoo)", en: "Sung Jinwoo" },
      { uz: "Cha Hae-In", ru: "Ча Хэин", en: "Cha Hae-In" },
      { uz: "Yoo Jinho", ru: "Ю Джинхо", en: "Yoo Jinho" },
      { uz: "Igris", ru: "Игрис", en: "Igris" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Ikki marta uyg‘ongan Sung Jinwoo «Tizim» (System) orqali yagona o‘sish qobiliyatiga ega ovchiga aylanadi.",
      ru: "Сон Джину получает доступ к «Системе» и начинает прокачивать свой уровень в одиночку.",
      en: "Sung Jinwoo becomes the sole Hunter capable of leveling up through the System.",
    },
  },
  {
    id: "dandadan-okarun-name",
    animeRomaji: "Dandadan",
    difficulty: 2,
    question: {
      uz: "«Dandadan» animeda Okarunning haqiqiy ismi nima?",
      ru: "Какое настоящее имя Окаруна в аниме «Dandadan»?",
      en: "What is Okarun's real name in «Dandadan»?",
    },
    options: [
      { uz: "Ken Takakura", ru: "Кэн Такакура", en: "Ken Takakura" },
      { uz: "Momo Ayase", ru: "Момо Аясэ", en: "Momo Ayase" },
      { uz: "Jiji Enjoji", ru: "Дзидзи Эндзёдзи", en: "Jiji Enjoji" },
      { uz: "Aira Shiratori", ru: "Айра Сиратори", en: "Aira Shiratori" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Okarunning asl ismi mashhur aktyor Ken Takakura bilan bir xil bo‘lgani uchun Momo unga «Okarun» laqabini beradi.",
      ru: "Его зовут так же, как любимого актёра Момо — Кэн Такакура, поэтому она прозвала его Окаруном.",
      en: "He shares his real name, Ken Takakura, with Momo's favorite celebrity actor.",
    },
  },
  {
    id: "sakamoto-store",
    animeRomaji: "SAKAMOTO DAYS",
    difficulty: 1,
    question: {
      uz: "«Sakamoto Days»da Taro Sakamoto qotillik olamidan ketib, qanday do‘kon ochadi?",
      ru: "Какой магазин открывает Таро Сакамото после ухода из мира наёмных убийц в «Sakamoto Days»?",
      en: "What type of store does Taro Sakamoto run after retiring from the assassin world in «Sakamoto Days»?",
    },
    options: [
      { uz: "Mahalla do‘koni (Convenience store)", ru: "Круглосуточный магазин (комбини)", en: "Convenience store" },
      { uz: "Kitob do‘koni", ru: "Книжный магазин", en: "Bookstore" },
      { uz: "Ramen restoran", ru: "Рамэнная", en: "Ramen shop" },
      { uz: "Gullar do‘koni", ru: "Цветочный магазин", en: "Flower shop" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Taro Sakamoto oila qurib, tinch hayot kechirish uchun kichik mahalla do‘konini (Sakamoto Shoten) yuritadi.",
      ru: "Выйдя на пенсию ради семьи, Сакамото держит скромный магазинчик у дома.",
      en: "After retiring for love and family, Sakamoto runs a neighborhood convenience store.",
    },
  },
  {
    id: "dbz-main-hero",
    animeRomaji: "Dragon Ball Z",
    difficulty: 1,
    question: {
      uz: "«Dragon Ball Z» seriyasining bosh qahramoni — Yer himoyachisi bo‘lgan sayyan kim?",
      ru: "Как зовут главного героя сериала «Dragon Ball Z»?",
      en: "What is the name of the main protagonist of the «Dragon Ball Z» series?",
    },
    options: [
      { uz: "Son Goku", ru: "Сон Гоку", en: "Goku" },
      { uz: "Vegeta", ru: "Веджета", en: "Vegeta" },
      { uz: "Piccolo", ru: "Пикколо", en: "Piccolo" },
      { uz: "Frieza", ru: "Фриза", en: "Frieza" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Son Goku (sayyan nomi Kakarot) — «Dragon Ball» olamining bosh qahramoni.",
      ru: "Сон Гоку (Какарот) — главный герой и сильнейший защитник Земли в «Dragon Ball».",
      en: "Goku (born Kakarot) is the central Saiyan hero of the Dragon Ball franchise.",
    },
  },

  /* ── Qo‘shimcha mashhur lore savollar ─────────────────────────────────── */
  {
    id: "sf-operation-strix",
    animeRomaji: "SPY×FAMILY",
    difficulty: 2,
    question: {
      uz: "«SPY x FAMILY»da Twilight (Loid) tinchlikni saqlash uchun olib borayotgan maxfiy topshiriq qanday nomlanadi?",
      ru: "Как называется секретная миссия Сумрака (Лойда) по сохранению мира в «SPY x FAMILY»?",
      en: "What is the codename of Twilight's mission to maintain peace in «SPY x FAMILY»?",
    },
    options: [
      { uz: "Strix operatsiyasi (Operation Strix)", ru: "Операция «Стрикс»", en: "Operation Strix" },
      { uz: "Eden operatsiyasi", ru: "Операция «Эдем»", en: "Operation Eden" },
      { uz: "Tikan operatsiyasi", ru: "Операция «Шип»", en: "Operation Thorn" },
      { uz: "O‘t o‘chirish operatsiyasi", ru: "Операция «Факел»", en: "Operation Torch" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Loid «Operation Strix»ni bajarish uchun soxta oila tuzib, Anyani Eden akademiyasiga kiritadi.",
      ru: "Ради операции «Стрикс» Лойд создаёт фиктивную семью Форджер.",
      en: "Loid creates the Forger family specifically to complete Operation Strix.",
    },
  },
  {
    id: "hxh-gon-sacrifice",
    animeRomaji: "HUNTER×HUNTER (2011)",
    difficulty: 5,
    question: {
      uz: "«Hunter x Hunter»da Gon Neferpitouni yengish uchun katta yoshdagi shaklga kirganda nimasini qurbon qiladi?",
      ru: "Чем жертвует Гон, чтобы превратиться во взрослую форму и победить Питу в «Hunter x Hunter»?",
      en: "What does Gon sacrifice to defeat Pitou in his transformed adult form in «Hunter x Hunter»?",
    },
    options: [
      { uz: "Kelajakda ega bo‘lishi mumkin bo‘lgan barcha kuch-qudratini", ru: "Всей силой, которой он когда-либо мог обладать", en: "All the power he would ever have" },
      { uz: "Killua bilan do‘stligini", ru: "Дружбой с Киллуа", en: "His friendship with Killua" },
      { uz: "Faqat o‘ng qo‘lini", ru: "Только правой рукой", en: "Only his right arm" },
      { uz: "Hunter litsenziyasini", ru: "Лицензией Охотника", en: "His Hunter License" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Gon o‘zining kelajakdagi barcha potensiali va Nen kuchini bir lahzada ishlatish evaziga Pitouni mag‘lub etadi.",
      ru: "Гон заключает клятву и отдаёт весь свой будущий потенциал ради победы над Неферпиту.",
      en: "Gon makes a Nen vow sacrificing all of his future potential to overpower Neferpitou.",
    },
  },
  {
    id: "fmab-five-sacrifices",
    animeRomaji: "Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST",
    difficulty: 5,
    question: {
      uz: "«Fullmetal Alchemist: Brotherhood»da Ota (Father) o‘z rejasini amalga oshirish uchun talab qilgan «5 ta qurbon» kimlar edi?",
      ru: "Кто такие «пять жертв», необходимые Отцу для его плана в «Fullmetal Alchemist: Brotherhood»?",
      en: "What are the «five sacrifices» Father needs to enact his plan in «Fullmetal Alchemist: Brotherhood»?",
    },
    options: [
      { uz: "«Haqiqat» (Truth)ni ko‘rgan beshta alkimyogar", ru: "Пять алхимиков, видевших «Истину»", en: "Five alchemists who have seen the «Truth»" },
      { uz: "Beshta Gomunkul", ru: "Пять гомункулов", en: "Five Homunculi" },
      { uz: "Beshta qirollik askari", ru: "Пять королевских солдат", en: "Five royal soldiers" },
      { uz: "Beshta davlat rahbari", ru: "Пять глав государств", en: "Five world leaders" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "«Haqiqat» darvozasini ochgan 5 alkimyogar (Edward, Alphonse, Izumi, Hohenheim va Roy Mustang) qurbon sifatida tanlangan.",
      ru: "Пятью жертвами стали алхимики, прошедшие через Врата Истины.",
      en: "Father required five human sacrifices — alchemists who had opened the Gate of Truth.",
    },
  },
];
