import type { CuratedPlot } from "./curated";

/**
 * Mashhur animelar ichidan syujet, qahramonlar, qobiliyatlar va voqealar bo‘yicha
 * qo‘shimcha trivia savollari (2-qism: MHA, CSM, Tokyo Ghoul, SAO, SPY×FAMILY, OPM, Frieren, Code Geass, Steins;Gate, Haikyuu, Bleach, Vinland Saga, Mob Psycho, Dr. STONE).
 */
export const CURATED_LORE_B: CuratedPlot[] = [
  /* ── My Hero Academia (Boku no Hero Academia) ─────────────────────────── */
  {
    id: "mha-ua-high",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 1,
    question: {
      uz: "«My Hero Academia»da Izuku Midoriya qaysi nufuzli qahramonlar akademiyasiga o‘qishga kiradi?",
      ru: "В какую престижную геройскую академию поступает Изуку Мидория в «My Hero Academia»?",
      en: "Which prestigious hero academy does Izuku Midoriya enroll in in «My Hero Academia»?",
    },
    options: [
      { uz: "U.A. (Yuuei) akademiyasi", ru: "Академия Юэй (U.A.)", en: "U.A. High School" },
      { uz: "Shiketsu akademiyasi", ru: "Академия Сикэцу", en: "Shiketsu High" },
      { uz: "Ketsubutsu akademiyasi", ru: "Академия Кэцубуцу", en: "Ketsubutsu Academy" },
      { uz: "Jujutsu kolleji", ru: "Магический колледж", en: "Jujutsu High" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Izuku va Bakugo Yaponiyadagi eng nufuzli qahramonlar maktabi — U.A. akademiyasining 1-A sinfiga kirishadi.",
      ru: "Изуку и Бакуго поступают в класс 1-A самой престижной геройской академии Японии — Юэй.",
      en: "Izuku and Bakugo enter Class 1-A at Japan's top hero school, U.A. High.",
    },
  },
  {
    id: "mha-all-might-name",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 3,
    question: {
      uz: "«My Hero Academia»da Tinchlik ramzi bo‘lgan All Mightning haqiqiy ismi nima?",
      ru: "Как по-настоящему зовут Всемогущего (All Might) в «My Hero Academia»?",
      en: "What is All Might's real name in «My Hero Academia»?",
    },
    options: [
      { uz: "Toshinori Yagi", ru: "Тосинори Яги", en: "Toshinori Yagi" },
      { uz: "Enji Todoroki", ru: "Энджи Тодороки", en: "Enji Todoroki" },
      { uz: "Shota Aizawa", ru: "Сёта Айдзава", en: "Shota Aizawa" },
      { uz: "Keigo Takami", ru: "Кэйго Таками", en: "Keigo Takami" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "All Mightning asl ismi Toshinori Yagi; Enji Todoroki esa Endeavor.",
      ru: "Настоящее имя Всемогущего — Тосинори Яги, а Энджи Тодороки — это Старатель.",
      en: "All Might's real name is Toshinori Yagi, while Enji Todoroki is Endeavor.",
    },
  },
  {
    id: "mha-aizawa-quirk",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 2,
    question: {
      uz: "«My Hero Academia»da 1-A sinf rahbari Shota Aizawaning (Eraser Head) kuchi nima qiladi?",
      ru: "Что делает причуда классного руководителя 1-A Сёты Айдзавы (Сотриголовы) в «My Hero Academia»?",
      en: "What does Class 1-A homeroom teacher Shota Aizawa's (Eraser Head) Quirk do in «My Hero Academia»?",
    },
    options: [
      { uz: "Ko‘zi bilan qarab boshqalarning kuchini (Quirk) vaqtincha o‘chiradi", ru: "Отключает причуду любого, на кого он смотрит", en: "Erases the Quirk of anyone he looks at" },
      { uz: "Odamlarning xotirasini o‘chiradi", ru: "Стирает память людей", en: "Erases people's memories" },
      { uz: "Gravitatsiyani nolga tushiradi", ru: "Обнуляет гравитацию", en: "Nullifies gravity" },
      { uz: "Muz va olov yaratadi", ru: "Создаёт лёд и пламя", en: "Creates ice and fire" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Aizawa ko‘zini pirpiratmasdan qarab tursa, raqibining Quirkini vaqtincha to‘xtatib turadi.",
      ru: "Пока Айдзава смотрит на цель не моргая, причуда противника не работает.",
      en: "As long as Aizawa keeps his eyes open and looks at a target, their Quirk is erased.",
    },
  },
  {
    id: "mha-bakugo-quirk",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 2,
    question: {
      uz: "«My Hero Academia»da Katsuki Bakugoning portlash kuchi nimaning hisobiga ishlaydi?",
      ru: "За счёт чего работает причуда «Взрыв» Кацуки Бакуго в «My Hero Academia»?",
      en: "How does Katsuki Bakugo's Explosion Quirk work in «My Hero Academia»?",
    },
    options: [
      { uz: "Kaftlaridan nitroglitseringa o‘xshash ter ajralib portlaydi", ru: "Его ладони выделяют похожий на нитроглицерин пот", en: "His palms secrete nitroglycerin-like sweat that he detonates" },
      { uz: "Nafasidan uchqun chiqadi", ru: "Он выдыхает искры", en: "He breathes sparks" },
      { uz: "Yer ostidan magma tortadi", ru: "Он притягивает магму", en: "He draws magma from underground" },
      { uz: "Ovoz to‘lqinlarini portlatadi", ru: "Взрывает звуковые волны", en: "He detonates sound waves" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Bakugoning kaftlaridagi ter bezlari nitroglitserin kabi modda chiqaradi va u buni istagancha portlatadi.",
      ru: "Пот на ладонях Бакуго по свойствам напоминает нитроглицерин, который он может подрывать.",
      en: "Bakugo sweats a nitroglycerin-like substance from his palms and ignites it at will.",
    },
  },
  {
    id: "mha-todoroki-scar",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 4,
    question: {
      uz: "«My Hero Academia»da Shoto Todorokining chap ko‘zi atrofidagi kuyish izi qanday paydo bo‘lgan?",
      ru: "Как у Сёто Тодороки появился ожог вокруг левого глаза в «My Hero Academia»?",
      en: "How did Shoto Todoroki get the burn scar around his left eye in «My Hero Academia»?",
    },
    options: [
      { uz: "Onasi Rei Todoroki vahimada uning yuziga qaynagan suv quyib yuborgan", ru: "Его мать Рэй в панике плеснула ему в лицо кипятком", en: "His mother Rei panicked and poured boiling water on his face" },
      { uz: "Otasining olovli mashg‘ulotida kuygan", ru: "Во время тренировки с отцом", en: "During fire training with Endeavor" },
      { uz: "Dabi bilan jangda olgan", ru: "В бою с Даби", en: "In a fight against Dabi" },
      { uz: "Bakugo portlashidan qolgan", ru: "От взрыва Бакуго", en: "From Bakugo's explosion" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Ruhiy bosim ostida qolgan onasi Shotoning chap tomonini Endeavorga o‘xshatib qo‘rqib ketib, qaynoq suv sepib yuborgan.",
      ru: "Из-за стресса его мать испугалась сходства левой стороны Сёто со Старателем и плеснула кипятком.",
      en: "Under severe stress, Shoto's mother panicked at his resemblance to Endeavor and poured boiling water on his eye.",
    },
  },
  {
    id: "mha-stain-ideology",
    animeRomaji: "Boku no Hero Academia",
    difficulty: 5,
    question: {
      uz: "«My Hero Academia»da Qahramonlar qotili Stainning Quirk kuchi qanday ishlaydi?",
      ru: "Как действует причуда Убийцы героев Стейна в «My Hero Academia»?",
      en: "How does Hero Killer Stain's Quirk work in «My Hero Academia»?",
    },
    options: [
      { uz: "Raqibning qonini yalasa, uni falaj qilib qo‘yadi (Bloodcurdle)", ru: "Парализует цель, если попробует её кровь", en: "He paralyzes anyone whose blood he ingests" },
      { uz: "Soyani ushlab harakatdan to‘xtatadi", ru: "Останавливает цель через её тень", en: "He freezes targets by stepping on their shadow" },
      { uz: "Qilichi tekkan joyni muzlatadi", ru: "Замораживает всё, чего касается мечом", en: "Freezes anything his blade touches" },
      { uz: "Odamni ko‘rinmas qiladi", ru: "Делает людей невидимыми", en: "Turns people invisible" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Stainning «Bloodcurdle» kuchi raqib qonini yalash orqali uni 8 daqiqagacha (qon guruhiga qarab) falaj qiladi.",
      ru: "Причуда Стейна «Свёртывание крови» парализует жертву после того, как он попробует её кровь.",
      en: "Stain's Bloodcurdle Quirk paralyzes opponents once he ingests a drop of their blood.",
    },
  },

  /* ── Chainsaw Man ─────────────────────────────────────────────────────── */
  {
    id: "csm-pochita-form",
    animeRomaji: "Chainsaw Man",
    difficulty: 1,
    question: {
      uz: "«Chainsaw Man»da Denjining sadoqatli do‘sti Pochita dastlab qanday ko‘rinishda bo‘ladi?",
      ru: "В каком облике появляется верный друг Дэнджи Почита в начале «Chainsaw Man»?",
      en: "What does Denji's loyal companion Pochita look like at the start of «Chainsaw Man»?",
    },
    options: [
      { uz: "Boshida arrasi bor to‘q sariq kuchukcha", ru: "Оранжевый щенок с бензопилой на лбу", en: "An orange puppy with a chainsaw on its head" },
      { uz: "Qora mushuk", ru: "Чёрный кот", en: "A black cat" },
      { uz: "Qizil tulki", ru: "Красная лиса", en: "A red fox" },
      { uz: "Kichkina ajdaho", ru: "Маленький дракон", en: "A tiny dragon" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Pochita — boshida arra tishi va dumida starter arqoni bor kichkina to‘q sariq kuchukcha ko‘rinishidagi shayton.",
      ru: "Почита выглядит как милый оранжевый пёсик с пилой из головы и шнуром вместо хвоста.",
      en: "Pochita appears as a small orange dog-like devil with a chainsaw protruding from its forehead.",
    },
  },
  {
    id: "csm-denji-dream",
    animeRomaji: "Chainsaw Man",
    difficulty: 2,
    question: {
      uz: "«Chainsaw Man»ning boshida kambag‘al Denjining eng oddiy orzularidan biri nima edi?",
      ru: "Какая была одна из самых простых заветных мечт нищего Дэнджи в начале «Chainsaw Man»?",
      en: "What was one of impoverished Denji's simple dreams at the start of «Chainsaw Man»?",
    },
    options: [
      { uz: "Non ustiga murabbo (jem) surtib yeyish", ru: "Съесть тост с джемом", en: "To eat toast with jam on it" },
      { uz: "Dunyo hukmdori bo‘lish", ru: "Стать правителем мира", en: "To rule the world" },
      { uz: "O‘z qasrini qurish", ru: "Построить собственный замок", en: "To build his own castle" },
      { uz: "Kosmosga uchish", ru: "Полететь в космос", en: "To fly to space" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Qarz to‘lab ochlikda yashagan Denji oddiygina murabboli non yeyishni va oddiy insondek yashashni orzu qilar edi.",
      ru: "Живший в нищете Дэнджи мечтал о самых простых вещах — например, съесть тост с джемом.",
      en: "Living in extreme poverty, Denji dreamed of simple pleasures like eating toast with jam.",
    },
  },
  {
    id: "csm-power-pet",
    animeRomaji: "Chainsaw Man",
    difficulty: 3,
    question: {
      uz: "«Chainsaw Man»da Qon iblisi Powerning eng yaxshi ko‘rgan uy hayvoni — mushugining ismi nima?",
      ru: "Как зовут любимую кошку Пауэр в «Chainsaw Man»?",
      en: "What is the name of Power's beloved pet cat in «Chainsaw Man»?",
    },
    options: [
      { uz: "Meowy (Nyako)", ru: "Мяука (Няко)", en: "Meowy (Nyako)" },
      { uz: "Pochita", ru: "Почита", en: "Pochita" },
      { uz: "Kon", ru: "Кон", en: "Kon" },
      { uz: "Kuro", ru: "Куро", en: "Kuro" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Power mushugi Meowy (yaponcha Nyako)ni qutqarish uchun Denjini Ko‘rshapalak shaytoniga tuzoqqa tushiradi.",
      ru: "Ради спасения своей кошки Мяуки Пауэр поначалу предаёт Дэнджи Демону-летучей мыши.",
      en: "Power initially lures Denji into a trap to rescue her beloved cat, Meowy.",
    },
  },
  {
    id: "csm-aki-fox",
    animeRomaji: "Chainsaw Man",
    difficulty: 3,
    question: {
      uz: "«Chainsaw Man»da Aki Hayakawa «Kon!» so‘zini aytib qaysi shaytonni chaqiradi?",
      ru: "Какого демона призывает Аки Хаякава словом «Кон!» в «Chainsaw Man»?",
      en: "Which devil does Aki Hayakawa summon by saying «Kon!» in «Chainsaw Man»?",
    },
    options: [
      { uz: "Tulki shaytoni (Fox Devil)", ru: "Демона-лиса", en: "The Fox Devil" },
      { uz: "Qilich shaytoni", ru: "Демона-меча", en: "The Sword Devil" },
      { uz: "Kelajak shaytoni", ru: "Демона будущего", en: "The Future Devil" },
      { uz: "Bo‘ri shaytoni", ru: "Демона-волка", en: "The Wolf Devil" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Aki barmoqlarini tulki shaklida bukib «Kon!» desa, ulkan Tulki shaytoni raqibni yutib yuboradi.",
      ru: "Аки складывает пальцы в форме лисы и говорит «Кон!», призывая Демона-лиса.",
      en: "Aki makes a fox hand sign and says «Kon!» to summon the Fox Devil.",
    },
  },
  {
    id: "csm-makima-devil",
    animeRomaji: "Chainsaw Man",
    difficulty: 4,
    question: {
      uz: "«Chainsaw Man»da Makima aslida qaysi shayton ekani ma’lum bo‘ladi?",
      ru: "Каким демоном на самом деле является Макима в «Chainsaw Man»?",
      en: "Which devil is Makima revealed to be in «Chainsaw Man»?",
    },
    options: [
      { uz: "Nazorat shaytoni (Control Devil)", ru: "Демон Контроля", en: "The Control Devil" },
      { uz: "Qurol shaytoni (Gun Devil)", ru: "Демон Огнестрельного Оружия", en: "The Gun Devil" },
      { uz: "Qon shaytoni (Blood Devil)", ru: "Демон Крови", en: "The Blood Devil" },
      { uz: "Zulmat shaytoni (Darkness Devil)", ru: "Демон Тьмы", en: "The Darkness Devil" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Makima o‘zidan pastroq deb bilgan barcha mavjudotlarni bo‘ysundira oladigan Nazorat shaytonidir.",
      ru: "Макима — Демон Контроля, способная подчинять любого, кого считает ниже себя.",
      en: "Makima is the Control Devil, capable of dominating anyone she perceives as inferior.",
    },
  },

  /* ── Tokyo Ghoul ──────────────────────────────────────────────────────── */
  {
    id: "tg-anteiku-cafe",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 1,
    question: {
      uz: "«Tokyo Ghoul»da Ken Kaneki va Touka ishlaydigan qahvaxona qanday ataladi?",
      ru: "Как называется кофейня, в которой работают Кэн Канеки и Тоука в «Tokyo Ghoul»?",
      en: "What is the name of the coffee shop where Kaneki and Touka work in «Tokyo Ghoul»?",
    },
    options: [
      { uz: "Anteiku", ru: "Антейку", en: "Anteiku" },
      { uz: "Re:", ru: "Re:", en: "Re:" },
      { uz: "Aogiri", ru: "Аогири", en: "Aogiri" },
      { uz: "Cochlea", ru: "Кохлия", en: "Cochlea" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Yoshimura boshqaradigan «Anteiku» qahvaxonasi tinchliksevar gullarga yordam beradigan maskan edi.",
      ru: "Кофейня «Антейку» под управлением Ёсимуры служила убежищем для мирных гулей.",
      en: "Anteiku, managed by Yoshimura, is a café that secretly aids peaceful ghouls.",
    },
  },
  {
    id: "tg-coffee-reason",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 2,
    question: {
      uz: "«Tokyo Ghoul»da gullar oddiy ovqatlar orasidan faqat nima icha oladi?",
      ru: "Что из обычной человеческой пищи могут спокойно употреблять гули в «Tokyo Ghoul»?",
      en: "What is the only human food or drink that ghouls can enjoy without getting sick in «Tokyo Ghoul»?",
    },
    options: [
      { uz: "Qahva (Kofe)", ru: "Кофе", en: "Coffee" },
      { uz: "Yashil choy", ru: "Зелёный чай", en: "Green tea" },
      { uz: "Meva sharbati", ru: "Фруктовый сок", en: "Fruit juice" },
      { uz: "Sut", ru: "Молоко", en: "Milk" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "«Tokyo Ghoul»da gullar oddiy taomlardan ko‘ngli ayniydi, faqat qahvani bemalol icha oladilar.",
      ru: "В «Tokyo Ghoul» гулям противна вся обычная еда, кроме кофе.",
      en: "In «Tokyo Ghoul», coffee is the sole human beverage that ghouls can consume normally.",
    },
  },
  {
    id: "tg-rize-organ",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 2,
    question: {
      uz: "«Tokyo Ghoul»da Ken Kanekiga qaysi gulning a’zolari ko‘chirib o‘tkazilgan?",
      ru: "Органы какого гуля пересадили Кэну Канеки в «Tokyo Ghoul»?",
      en: "Whose organs were transplanted into Ken Kaneki in «Tokyo Ghoul»?",
    },
    options: [
      { uz: "Rize Kamishiro", ru: "Ризэ Камисиро", en: "Rize Kamishiro" },
      { uz: "Touka Kirishima", ru: "Тоука Кирисима", en: "Touka Kirishima" },
      { uz: "Eto Yoshimura", ru: "Это Ёсимура", en: "Eto Yoshimura" },
      { uz: "Shuu Tsukiyama", ru: "Сю Цукияма", en: "Shuu Tsukiyama" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Po‘lat to‘sinlar qulashidan so‘ng doktor Kano Rize Kamishironing organlarini Kanekiga ko‘chirib o‘tkazadi.",
      ru: "После инцидента со стальными балками доктор Кано пересадил Канеки органы Ризэ Камисиро.",
      en: "After the steel beam accident, Dr. Kanou transplanted Rize Kamishiro's organs into Kaneki.",
    },
  },
  {
    id: "tg-jason-counting",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 3,
    question: {
      uz: "«Tokyo Ghoul»da qiynoq paytida Jeyson (Yamori) Kanekiga 1000 dan nechagacha sanashni buyuradi?",
      ru: "От 1000 по сколько заставлял отсчитывать Канеки Джейсон (Ямори) во время пыток в «Tokyo Ghoul»?",
      en: "During his torture in «Tokyo Ghoul», what number does Jason (Yamori) force Kaneki to subtract from 1000?",
    },
    options: [
      { uz: "7 tadan ayirib sanashni (1000 − 7)", ru: "По 7 (1000 − 7)", en: "Subtracting by 7 (1000 − 7)" },
      { uz: "3 tadan ayirib sanashni", ru: "По 3 (1000 − 3)", en: "Subtracting by 3" },
      { uz: "9 tadan ayirib sanashni", ru: "По 9 (1000 − 9)", en: "Subtracting by 9" },
      { uz: "13 tadan ayirib sanashni", ru: "По 13 (1000 − 13)", en: "Subtracting by 13" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Kaneki hushini yo‘qotmaslik uchun «1000 minus 7» deb sanab boradi va oxirida sochlari oqarib o‘zgaradi.",
      ru: "Чтобы не потерять рассудок, Канеки отсчитывал от 1000 по 7: 993, 986, 979...",
      en: "Kaneki counts down from 1000 by 7s to stay sane before finally snapping and embracing his ghoul side.",
    },
  },
  {
    id: "tg-ccg-weapon",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 4,
    question: {
      uz: "«Tokyo Ghoul»da CCG tergovchilari gullarga qarshi ishlatadigan, kagunedan yasalgan qurollar nima deb ataladi?",
      ru: "Как называется оружие следователей CCG, созданное из кагунэ гулей в «Tokyo Ghoul»?",
      en: "What are the ghoul-hunting weapons crafted from kagune used by CCG investigators in «Tokyo Ghoul»?",
    },
    options: [
      { uz: "Quinque (Kvinke)", ru: "Куинке (Quinque)", en: "Quinque" },
      { uz: "Kagune", ru: "Кагунэ", en: "Kagune" },
      { uz: "Kakuhou", ru: "Какухо", en: "Kakuhou" },
      { uz: "Rc quroli", ru: "Оружие Rc", en: "Rc Blade" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "CCG tergovchilari yengilgan gullarning kakuhousidan «Quinque» nomli qurollar yasashadi.",
      ru: "Следователи CCG используют чемоданы с оружием «Куинке», изготовленным из какухо гулей.",
      en: "CCG investigators wield Quinques — weapons forged from a ghoul's kakuhou.",
    },
  },
  {
    id: "tg-kaneki-nickname",
    animeRomaji: "Tokyo Ghoul",
    difficulty: 3,
    question: {
      uz: "«Tokyo Ghoul»da CCG tergovchilari niqobli Ken Kanekiga qanday kod nom berishadi?",
      ru: "Какое кодовое имя дали Кэну Канеки следователи CCG в «Tokyo Ghoul»?",
      en: "What codename do CCG investigators give Ken Kaneki in «Tokyo Ghoul»?",
    },
    options: [
      { uz: "Ko‘zbog‘ich (Eyepatch)", ru: "Глазная повязка (Eyepatch)", en: "Eyepatch" },
      { uz: "Qizil niqob", ru: "Красная маска", en: "Red Mask" },
      { uz: "Qora qarg‘a", ru: "Чёрный ворон", en: "Black Crow" },
      { uz: "Oq boyqush", ru: "Белая сова", en: "White Owl" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Uta yasab bergan bir ko‘zi yopiq niqob tufayli CCG uni «Eyepatch» (Ko‘zbog‘ich) deb ataydi.",
      ru: "Из-за маски с повязкой на одном глазу CCG прозвали Канеки «Глазная повязка».",
      en: "Because of his one-eyed mask, the CCG designates Kaneki as «Eyepatch».",
    },
  },

  /* ── Sword Art Online ─────────────────────────────────────────────────── */
  {
    id: "sao-creator",
    animeRomaji: "Sword Art Online",
    difficulty: 2,
    question: {
      uz: "«Sword Art Online»da 10 ming o‘yinchini Aincrad ichida qamab qo‘ygan o‘yin yaratuvchisi kim edi?",
      ru: "Кто создал «Sword Art Online» и запер 10 000 игроков в Айнкраде?",
      en: "Who created «Sword Art Online» and trapped 10,000 players inside Aincrad?",
    },
    options: [
      { uz: "Akihiko Kayaba (Heathcliff)", ru: "Акихико Каяба (Хитклифф)", en: "Akihiko Kayaba (Heathcliff)" },
      { uz: "Nobuyuki Sugou", ru: "Нобуюки Суго", en: "Nobuyuki Sugou" },
      { uz: "Klein", ru: "Кляйн", en: "Klein" },
      { uz: "Eiji Nochizawa", ru: "Эйдзи Нотидзава", en: "Eiji Nochizawa" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "NerveGear va SAO yaratuvchisi Akihiko Kayaba o‘yin ichida Heathcliff nomi bilan gildiya boshlig‘i bo‘lib yurgan.",
      ru: "Создатель SAO Акихико Каяба скрывался под аватаром Хитклиффа, лидера «Рыцарей Крови».",
      en: "SAO's creator Akihiko Kayaba secretly played among the players as Heathcliff.",
    },
  },
  {
    id: "sao-kirito-skill",
    animeRomaji: "Sword Art Online",
    difficulty: 3,
    question: {
      uz: "«Sword Art Online»da faqat Kiritoga nasib etgan noyob qobiliyat qaysi?",
      ru: "Какой уникальный навык получил только Кирито в «Sword Art Online»?",
      en: "What unique skill was granted exclusively to Kirito in «Sword Art Online»?",
    },
    options: [
      { uz: "Ikki qilich bilan jang qilish (Dual Blades)", ru: "Парные клинки (Dual Blades)", en: "Dual Blades" },
      { uz: "Muqaddas qilich", ru: "Святой клинок", en: "Holy Sword" },
      { uz: "Qorong‘u sehr", ru: "Тёмная магия", en: "Dark Magic" },
      { uz: "Tezkor qalqon", ru: "Скоростной щит", en: "Speed Shield" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Eng tez reaksiya vaqtiga ega o‘yinchiga beriladigan «Dual Blades» mahorati Kiritoga tushgan.",
      ru: "Уникальный навык «Парные клинки» достался Кирито за самую быструю реакцию среди игроков.",
      en: "Dual Blades was awarded to Kirito for having the fastest reaction time in SAO.",
    },
  },
  {
    id: "sao-beater",
    animeRomaji: "Sword Art Online",
    difficulty: 3,
    question: {
      uz: "«Sword Art Online»da beta-tester va chiter so‘zlaridan yasalgan, Kiritoga qo‘yilgan laqab nima?",
      ru: "Какое прозвище (от слов «бета-тестер» и «читер») получил Кирито в «Sword Art Online»?",
      en: "What portmanteau nickname (combining beta tester and cheater) does Kirito adopt in «Sword Art Online»?",
    },
    options: [
      { uz: "Beater", ru: "Битер (Beater)", en: "Beater" },
      { uz: "Soloist", ru: "Солист", en: "Soloist" },
      { uz: "Blacksmith", ru: "Кузнец", en: "Blacksmith" },
      { uz: "Breaker", ru: "Брейкер", en: "Breaker" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Birinchi qavat bossidan keyin Kirito boshqa beta-testerlarni himoya qilish uchun o‘zini «Beater» deb ataydi.",
      ru: "Чтобы отвести гнев от других бета-тестеров, Кирито называет себя «Битером».",
      en: "Kirito takes on the label «Beater» to deflect blame away from other beta testers.",
    },
  },
  {
    id: "sao-asuna-title",
    animeRomaji: "Sword Art Online",
    difficulty: 4,
    question: {
      uz: "«Sword Art Online»da Asuna qilich zarbalarining tezligi sababli qanday laqab olgan?",
      ru: "Какое прозвище получила Асуна за невероятную скорость атак в «Sword Art Online»?",
      en: "What nickname does Asuna earn for her blinding rapier speed in «Sword Art Online»?",
    },
    options: [
      { uz: "Chaqmoq (The Flash / Senkou)", ru: "Молния (The Flash)", en: "The Flash" },
      { uz: "Qora qilichboz", ru: "Чёрный мечник", en: "The Black Swordsman" },
      { uz: "Kumush malika", ru: "Серебряная принцесса", en: "Silver Princess" },
      { uz: "Qizil shamol", ru: "Красный ветер", en: "Red Wind" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Rapira bilan chaqmoqdek tez zarba bergani uchun Asunani «Chaqmoq» (The Flash) deb atashadi.",
      ru: "За молниеносные выпады рапирой Асуну прозвали «Молнией».",
      en: "Asuna is known across Aincrad as «The Flash» due to her lightning-fast rapier strikes.",
    },
  },

  /* ── SPY x FAMILY ─────────────────────────────────────────────────────── */
  {
    id: "sf-anya-snack",
    animeRomaji: "SPY×FAMILY",
    difficulty: 1,
    question: {
      uz: "«SPY x FAMILY»da Anya Forgerning eng sevimli yeguligi nima?",
      ru: "Какое любимое лакомство Ани Форджер в «SPY x FAMILY»?",
      en: "What is Anya Forger's favorite food in «SPY x FAMILY»?",
    },
    options: [
      { uz: "Yeryong‘oq (Peanuts)", ru: "Арахис", en: "Peanuts" },
      { uz: "Sabzi", ru: "Морковь", en: "Carrots" },
      { uz: "Muzqaymoq", ru: "Мороженое", en: "Ice cream" },
      { uz: "Pitsa", ru: "Пицца", en: "Pizza" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Anya yeryong‘oqni juda yaxshi ko‘radi, sabzini esa yomon ko‘radi.",
      ru: "Аня обожает арахис и терпеть не может морковь.",
      en: "Anya loves peanuts and hates carrots.",
    },
  },
  {
    id: "sf-loid-codename",
    animeRomaji: "SPY×FAMILY",
    difficulty: 2,
    question: {
      uz: "«SPY x FAMILY»da Loid Forgerning josuslik kod nomi nima?",
      ru: "Какой шпионский позывной у Лойда Форджера в «SPY x FAMILY»?",
      en: "What is Loid Forger's spy codename in «SPY x FAMILY»?",
    },
    options: [
      { uz: "Shafaq (Twilight)", ru: "Сумрак (Twilight)", en: "Twilight" },
      { uz: "Tikan malikasi (Thorn Princess)", ru: "Принцесса Шипов", en: "Thorn Princess" },
      { uz: "Qora soya", ru: "Чёрная тень", en: "Black Shadow" },
      { uz: "Tun burguti", ru: "Ночной орёл", en: "Night Eagle" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Westalisning eng mohir josusi Loid «Twilight» (Shafaq) nomi bilan tanilgan.",
      ru: "Лучший шпион Весталиса Лойд работает под позывным «Сумрак».",
      en: "Westalis's top spy Loid operates under the codename Twilight.",
    },
  },
  {
    id: "sf-yor-secret",
    animeRomaji: "SPY×FAMILY",
    difficulty: 2,
    question: {
      uz: "«SPY x FAMILY»da Yor Forgerning yashirin kasbi nima?",
      ru: "Какая тайная профессия у Йор Форджер в «SPY x FAMILY»?",
      en: "What is Yor Forger's secret profession in «SPY x FAMILY»?",
    },
    options: [
      { uz: "Yollanma qotil («Tikan malikasi»)", ru: "Наёмная убийца («Принцесса Шипов»)", en: "Assassin («Thorn Princess»)" },
      { uz: "Josus", ru: "Шпионка", en: "Spy" },
      { uz: "Maxfiy politsiya boshlig‘i", ru: "Глава тайной полиции", en: "Secret Police Chief" },
      { uz: "Gipnozchi", ru: "Гипнотизёр", en: "Hypnotist" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Yor kunduzi meriyada oddiy xodim, kechasi esa «Garden» tashkilotining «Tikan malikasi» nomli qotili.",
      ru: "Днём Йор — скромная сотрудница мэрии, а ночью — наёмница «Принцесса Шипов».",
      en: "By day Yor is a city hall clerk, and by night she is the assassin Thorn Princess.",
    },
  },
  {
    id: "sf-bond-power",
    animeRomaji: "SPY×FAMILY",
    difficulty: 3,
    question: {
      uz: "«SPY x FAMILY»da Forgerlar oilasining iti Bond qanday g‘ayritabiiy qobiliyatga ega?",
      ru: "Какой необычной способностью обладает пёс Бонд в «SPY x FAMILY»?",
      en: "What special ability does the Forger family's dog, Bond, possess in «SPY x FAMILY»?",
    },
    options: [
      { uz: "Kelajakni oldindan ko‘ra oladi", ru: "Видит будущее", en: "He can see into the future" },
      { uz: "Inson tilida gapira oladi", ru: "Умеет говорить по-человечески", en: "He can speak human language" },
      { uz: "Devordan o‘ta oladi", ru: "Проходит сквозь стены", en: "He can phase through walls" },
      { uz: "Fikrlarni o‘qiydi", ru: "Читает мысли", en: "He reads minds" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Bond kelajakni ko‘radi, Anya esa Bondning fikrini o‘qib kelajakdan xabardor bo‘ladi.",
      ru: "Бонд видит будущее, а Аня считывает его мысли, чтобы узнать, что произойдёт.",
      en: "Bond has precognition, and Anya reads his mind to see his visions of the future.",
    },
  },
  {
    id: "sf-eden-stars",
    animeRomaji: "SPY×FAMILY",
    difficulty: 4,
    question: {
      uz: "«SPY x FAMILY»da Eden akademiyasida «Imperial Scholar» bo‘lish uchun nechta Stella yulduzi to‘plash kerak?",
      ru: "Сколько звёзд Стелла нужно собрать в академии Эдем, чтобы стать Имперским учёным в «SPY x FAMILY»?",
      en: "How many Stella Stars must a student earn at Eden Academy to become an Imperial Scholar in «SPY x FAMILY»?",
    },
    options: [
      { uz: "8 ta Stella", ru: "8 звёзд Стелла", en: "8 Stella Stars" },
      { uz: "5 ta Stella", ru: "5 звёзд Стелла", en: "5 Stella Stars" },
      { uz: "10 ta Stella", ru: "10 звёзд Стелла", en: "10 Stella Stars" },
      { uz: "12 ta Stella", ru: "12 звёзд Стелла", en: "12 Stella Stars" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Operation Strix muvaffaqiyati uchun Anya 8 ta Stella olishi (yoki Damian bilan do‘stlashishi) kerak; 8 ta Tonitrus esa haydalishga olib keladi.",
      ru: "Для титула Имперского учёного нужно 8 звёзд Стелла (а 8 молний Тонитрус ведут к отчислению).",
      en: "Earning 8 Stella Stars makes a student an Imperial Scholar, while 8 Tonitrus Bolts mean expulsion.",
    },
  },

  /* ── One-Punch Man ────────────────────────────────────────────────────── */
  {
    id: "opm-genos-role",
    animeRomaji: "One Punch Man",
    difficulty: 1,
    question: {
      uz: "«One-Punch Man»da Saitamaning sodiq shogirdi bo‘lgan kiborg kim?",
      ru: "Как зовут киборга, ставшего верным учеником Сайтамы в «One-Punch Man»?",
      en: "Who is the cyborg who becomes Saitama's loyal disciple in «One-Punch Man»?",
    },
    options: [
      { uz: "Genos", ru: "Генос", en: "Genos" },
      { uz: "Mumen Rider", ru: "Ездок без прав", en: "Mumen Rider" },
      { uz: "King", ru: "Кинг", en: "King" },
      { uz: "Bang", ru: "Бэнг", en: "Bang" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "«Iblis kiborg» Genos Saitamaning kuchiga qoyil qolib uning shogirdiga aylanadi.",
      ru: "Киборг-демон Генос восхищается силой Сайтамы и становится его учеником.",
      en: "The Demon Cyborg Genos witnesses Saitama's power and insists on becoming his disciple.",
    },
  },
  {
    id: "opm-saitama-hero-name",
    animeRomaji: "One Punch Man",
    difficulty: 3,
    question: {
      uz: "«One-Punch Man»da Qahramonlar assotsiatsiyasi Saitamaga qanday qahramonlik laqabini beradi?",
      ru: "Какое геройское прозвище Ассоциация героев дала Сайтаме в «One-Punch Man»?",
      en: "What hero name does the Hero Association assign to Saitama in «One-Punch Man»?",
    },
    options: [
      { uz: "Kal plashch (Caped Baldy)", ru: "Лысый Плащ", en: "Caped Baldy" },
      { uz: "Bir zarba qiroli", ru: "Король Одного Удара", en: "One-Punch King" },
      { uz: "Temir musht", ru: "Железный Кулак", en: "Iron Fist" },
      { uz: "Sariq chaqmoq", ru: "Жёлтая Молния", en: "Yellow Flash" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Assotsiatsiya Saitamaga «Caped Baldy» (Kal plashch) degan kulgili nom beradi.",
      ru: "Ассоциация героев присвоила Сайтаме обидное прозвище «Лысый Плащ».",
      en: "The Hero Association gives Saitama the unflattering hero name «Caped Baldy».",
    },
  },
  {
    id: "opm-king-secret",
    animeRomaji: "One Punch Man",
    difficulty: 4,
    question: {
      uz: "«One-Punch Man»da S-darajali qahramon Kingning «King Engine» (Qirol motori) deb ataladigan tovushi aslida nima?",
      ru: "Что на самом деле представляет собой «Рёв Кинга» у героя S-класса Кинга в «One-Punch Man»?",
      en: "What is S-Class hero King's terrifying «King Engine» sound actually caused by in «One-Punch Man»?",
    },
    options: [
      { uz: "Qo‘rquvdan yuragining qattiq urishi", ru: "Сильное сердцебиение от страха", en: "His heart pounding rapidly out of fear" },
      { uz: "Ichiga o‘rnatilgan reaktor", ru: "Встроенный реактор", en: "An implanted reactor" },
      { uz: "Yashirin ovoz kuchaytirgich", ru: "Скрытый динамик", en: "A hidden speaker" },
      { uz: "Nafas olish texnikasi", ru: "Техника дыхания", en: "A breathing technique" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "King aslida oddiy geymer; u qo‘rqqanda yuragi juda qattiq dukurlaydi, dushmanlar esa buni jangovar aura deb o‘ylaydi.",
      ru: "Кинг — обычный геймер; когда он пугается, его сердце бьётся так громко, что враги в ужасе отступают.",
      en: "King is an ordinary gamer whose terrified heartbeat sounds like a roaring battle engine.",
    },
  },
  {
    id: "opm-boros-ship",
    animeRomaji: "One Punch Man",
    difficulty: 4,
    question: {
      uz: "«One-Punch Man» 1-mavsum yakunida A-shahar ustiga kelgan o‘zga sayyoraliklarning sardori kim edi?",
      ru: "Кто возглавлял армию пришельцев, разрушившую город A в финале 1-го сезона «One-Punch Man»?",
      en: "Who is the alien leader who attacks City A in the «One-Punch Man» Season 1 finale?",
    },
    options: [
      { uz: "Lord Boros", ru: "Лорд Борос", en: "Lord Boros" },
      { uz: "Garou", ru: "Гароу", en: "Garou" },
      { uz: "Deep Sea King", ru: "Глубоководный Царь", en: "Deep Sea King" },
      { uz: "Orochi", ru: "Орочи", en: "Orochi" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Koinot hukmdori Lord Boros o‘ziga teng raqib izlab Yerga keladi va Saitama bilan jang qiladi.",
      ru: "Повелитель Борос прилетел на Землю в поисках достойного соперника и сразился с Сайтамой.",
      en: "Lord Boros, Dominator of the Universe, came to Earth seeking a worthy fight and faced Saitama.",
    },
  },

  /* ── Frieren: Beyond Journey's End ────────────────────────────────────── */
  {
    id: "frieren-mimic",
    animeRomaji: "Sousou no Frieren",
    difficulty: 2,
    question: {
      uz: "«Frieren: Beyond Journey’s End»da ming yillik elf sehrgar Frierenning eng kulgili zaifligi nima?",
      ru: "Какая забавная слабость есть у тысячелетней эльфийки Фрирен в «Frieren: Beyond Journey’s End»?",
      en: "What comical weakness does the thousand-year-old mage Frieren have in «Frieren: Beyond Journey’s End»?",
    },
    options: [
      { uz: "Xazina sandig‘i niqobidagi mimik (yirtqich)larga aldanib qolaveradi", ru: "Постоянно попадается в ловушку мимиков под видом сундуков", en: "She keeps getting caught by chest-disguised Mimics" },
      { uz: "Suvdan qo‘rqadi", ru: "Боится воды", en: "She is afraid of water" },
      { uz: "Shirinlik yeya olmaydi", ru: "Не переносит сладкое", en: "She cannot eat sweets" },
      { uz: "Otga mina olmaydi", ru: "Не умеет ездить верхом", en: "She cannot ride horses" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Frieren 1% ehtimol bilan nodir sehr kitobi bo‘lishi mumkin deb, har doim mimik sandiqlarni ochib tishlanib qoladi.",
      ru: "Фрирен надеется найти редкий гримуар и каждый раз лезет в сундуки-мимики.",
      en: "Hoping for a 1% chance of a rare grimoire, Frieren always falls for Mimics.",
    },
  },
  {
    id: "frieren-party-hero",
    animeRomaji: "Sousou no Frieren",
    difficulty: 2,
    question: {
      uz: "«Frieren: Beyond Journey’s End»da Jinlar qirolini yenggan qahramonlar guruhining sardori — Qahramonning ismi nima?",
      ru: "Как звали Героя из отряда, победившего Короля Демонов в «Frieren: Beyond Journey’s End»?",
      en: "What was the name of the Hero who led Frieren's original party to defeat the Demon King?",
    },
    options: [
      { uz: "Himmel", ru: "Химмель", en: "Himmel" },
      { uz: "Eisen", ru: "Айзен", en: "Eisen" },
      { uz: "Heiter", ru: "Хайтер", en: "Heiter" },
      { uz: "Stark", ru: "Штарк", en: "Stark" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Himmel (Qahramon), Frieren (Sehrgar), Heiter (Ruhoniy) va Eisen (Jangchi) 10 yillik safarda g‘alaba qozonishgan.",
      ru: "Химмель, Фрирен, Хайтер и Айзен провели вместе 10-летнее приключение и победили Короля Демонов.",
      en: "Himmel the Hero, Frieren, Heiter, and Eisen defeated the Demon King after a 10-year journey.",
    },
  },
  {
    id: "frieren-zoltraak",
    animeRomaji: "Sousou no Frieren",
    difficulty: 4,
    question: {
      uz: "«Frieren: Beyond Journey’s End»da ilgari halokatli deb hisoblangan, keyinchalik esa «oddiy hujum sehri»ga aylangan afsun qaysi?",
      ru: "Какое заклинание раньше считалось смертоносным, а позже стало «обычной атакующей магией» в «Frieren: Beyond Journey’s End»?",
      en: "Which spell was once feared as killing magic before becoming «ordinary offensive magic» in «Frieren: Beyond Journey’s End»?",
    },
    options: [
      { uz: "Zoltraak", ru: "Золтраак (Zoltraak)", en: "Zoltraak" },
      { uz: "Judradjim", ru: "Джудраджим", en: "Judradjim" },
      { uz: "Vollzanbel", ru: "Волльзанбель", en: "Vollzanbel" },
      { uz: "Reelseiden", ru: "Рилсайден", en: "Reelseiden" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Qual yaratgan Zoltraakni insoniyat va Frieren o‘rganib, unga qarshi himoya ishlab chiqqanidan so‘ng u oddiy bazaviy afsunga aylangan.",
      ru: "После победы над Куалом человечество изучило Золтраак, и он стал базовым атакующим заклинанием.",
      en: "After analyzing Qual's Zoltraak, humanity standardized it as ordinary offensive magic.",
    },
  },
  {
    id: "frieren-aura-scale",
    animeRomaji: "Sousou no Frieren",
    difficulty: 4,
    question: {
      uz: "«Frieren: Beyond Journey’s End»da Frieren «Tarozili Aura»ni qanday hiyla bilan mag‘lub etadi?",
      ru: "Как Фрирен побеждает Ауру Гильотину в «Frieren: Beyond Journey’s End»?",
      en: "How does Frieren defeat Aura the Guillotine in «Frieren: Beyond Journey’s End»?",
    },
    options: [
      {
        uz: "Butun umri davomida mana quvvatini yashirib kelgani uchun tarozi Frieren foydasiga og‘adi",
        ru: "Фрирен всю жизнь скрывала истинный объём маны, и Весы Подчинения сработали против Ауры",
        en: "Frieren had suppressed her massive mana her whole life, turning Aura's Scales of Obedience against her",
      },
      { uz: "Fern orqadan o‘q uzadi", ru: "Ферн атакует со спины", en: "Fern snipes her from behind" },
      { uz: "Stark boltasi bilan tarozini sindiradi", ru: "Штарк разрубает весы топором", en: "Stark smashes the scales with his axe" },
      { uz: "Himmelning qilichidan foydalanadi", ru: "Использует меч Химмеля", en: "She uses Himmel's sword" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Frieren asrlar davomida manasini bostirib kelgan; to‘liq manasini ochgach, Auraning tarozisi uni xo‘jayin deb tan oladi.",
      ru: "Раскрыв свою истинную ману, Фрирен подчиняет Ауру её же Весами и приказывает ей обезглавить себя.",
      en: "Revealing her true mana overwhelms Aura's Scales of Obedience, forcing Aura to obey Frieren.",
    },
  },

  /* ── Code Geass ───────────────────────────────────────────────────────── */
  {
    id: "cg-zero-identity",
    animeRomaji: "Code Geass: Hangyaku no Lelouch",
    difficulty: 1,
    question: {
      uz: "«Code Geass»da Lelouch vi Britannia niqob taqib qanday nom bilan isyonchilarga boshchilik qiladi?",
      ru: "Под каким псевдонимом в маске Лелуш ви Британия возглавляет восстание в «Code Geass»?",
      en: "What masked alias does Lelouch vi Britannia use to lead the rebellion in «Code Geass»?",
    },
    options: [
      { uz: "Zero", ru: "Зеро (Zero)", en: "Zero" },
      { uz: "Kira", ru: "Кира", en: "Kira" },
      { uz: "Phantom", ru: "Фантом", en: "Phantom" },
      { uz: "V", ru: "V", en: "V" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Lelouch «Zero» nomi bilan «Qora Ritsarlar» (Black Knights) tashkilotini tuzadi.",
      ru: "Лелуш берёт псевдоним «Зеро» и создаёт Орден Чёрных Рыцарей.",
      en: "Lelouch dons a mask as «Zero» and founds the Order of the Black Knights.",
    },
  },
  {
    id: "cg-cc-pizza",
    animeRomaji: "Code Geass: Hangyaku no Lelouch",
    difficulty: 2,
    question: {
      uz: "«Code Geass»da sirli qiz C.C.ning eng yaxshi ko‘rgan taomi nima?",
      ru: "Какое любимое блюдо загадочной девушки C.C. в «Code Geass»?",
      en: "What is the mysterious girl C.C.'s favorite food in «Code Geass»?",
    },
    options: [
      { uz: "Pitsa", ru: "Пицца", en: "Pizza" },
      { uz: "Sushi", ru: "Суши", en: "Sushi" },
      { uz: "Ramen", ru: "Рамэн", en: "Ramen" },
      { uz: "Shokoladli tort", ru: "Шоколадный торт", en: "Chocolate cake" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "C.C. doim Lelouchning hisobidan pitsa buyurtma qiladi va hatto o‘yinchoq maskotni o‘ziga olib yuradi.",
      ru: "C.C. обожает пиццу и постоянно заказывает её на деньги Лелуша.",
      en: "C.C. has an obsessive love for pizza and frequently orders it on Lelouch's tab.",
    },
  },
  {
    id: "cg-geass-limit",
    animeRomaji: "Code Geass: Hangyaku no Lelouch",
    difficulty: 3,
    question: {
      uz: "«Code Geass»da Lelouchning Geass kuchi bir odamga nisbatan qanday cheklovga ega?",
      ru: "Какое ограничение есть у Гиасса Лелуша по отношению к одному человеку в «Code Geass»?",
      en: "What limitation does Lelouch's Geass have on any single person in «Code Geass»?",
    },
    options: [
      { uz: "Har bir odamga faqat bir marta ta’sir qiladi va ko‘ziga to‘g‘ridan-to‘g‘ri qarash kerak", ru: "Действует на одного человека лишь один раз при зрительном контакте", en: "It only works once per person and requires direct eye contact" },
      { uz: "Faqat tunda ishlaydi", ru: "Работает только ночью", en: "It only works at night" },
      { uz: "Faqat 5 daqiqa davom etadi", ru: "Длится всего 5 минут", en: "It lasts only 5 minutes" },
      { uz: "Faqat bolalarga ta’sir qiladi", ru: "Действует только на детей", en: "It only works on children" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Lelouchning Geassi bir odamga faqat bir marta ishlaydi, lekin berilgan buyruq umrbod saqlanishi mumkin.",
      ru: "Гиасс Лелуша можно применить к человеку только один раз, глядя ему в глаза.",
      en: "Lelouch can only use his Geass once on each person through direct eye contact.",
    },
  },
  {
    id: "cg-suzaku-mech",
    animeRomaji: "Code Geass: Hangyaku no Lelouch",
    difficulty: 4,
    question: {
      uz: "«Code Geass»da Suzaku Kururugi boshqaradigan oq-oltin rangli Knightmare Frame roboti qanday ataladi?",
      ru: "Как называется бело-золотой Найтмер, которым управляет Сузаку Куруруги в «Code Geass»?",
      en: "What is the name of the white-and-gold Knightmare Frame piloted by Suzaku Kururugi in «Code Geass»?",
    },
    options: [
      { uz: "Lancelot", ru: "Ланселот (Lancelot)", en: "Lancelot" },
      { uz: "Guren Mk-II", ru: "Гурэн Mk-II", en: "Guren Mk-II" },
      { uz: "Gawain", ru: "Гавейн", en: "Gawain" },
      { uz: "Shinkiro", ru: "Синкиро", en: "Shinkiro" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Suzaku 7-avlod eksperimental Knightmare — Lancelotning uchuvchisi edi.",
      ru: "Сузаку пилотирует экспериментальный Найтмер 7-го поколения «Ланселот».",
      en: "Suzaku pilots the seventh-generation prototype Knightmare Frame, Lancelot.",
    },
  },

  /* ── Steins;Gate ──────────────────────────────────────────────────────── */
  {
    id: "sg-okabe-phrase",
    animeRomaji: "Steins;Gate",
    difficulty: 2,
    question: {
      uz: "«Steins;Gate»da Rintaro Okabe (Hououin Kyouma)ning mashhur shiori nima?",
      ru: "Какая знаменитая фраза постоянно звучит от Ринтаро Окабэ (Хооина Кёмы) в «Steins;Gate»?",
      en: "What is Rintaro Okabe's (Hououin Kyouma) signature catchphrase in «Steins;Gate»?",
    },
    options: [
      { uz: "El Psy Kongroo", ru: "Эль Псай Конгру (El Psy Kongroo)", en: "El Psy Kongroo" },
      { uz: "Tuturu!", ru: "Тутуру!", en: "Tuturu!" },
      { uz: "Plus Ultra!", ru: "Плюс Ультра!", en: "Plus Ultra!" },
      { uz: "Dattebayo!", ru: "Даттэбайо!", en: "Dattebayo!" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Okabe telefon orqali soxta suhbatlarini doim «El Psy Kongroo» so‘zlari bilan yakunlaydi.",
      ru: "Окабэ всегда завершает свои воображаемые звонки фразой «Эль Псай Конгру».",
      en: "Okabe always signs off his fake phone calls with «El Psy Kongroo».",
    },
  },
  {
    id: "sg-phone-microwave",
    animeRomaji: "Steins;Gate",
    difficulty: 2,
    question: {
      uz: "«Steins;Gate»da o‘tmishga matnli xabar (D-Mail) yuboradigan qurilma nimadan yasalgan?",
      ru: "Из чего сделана машина времени для отправки D-Mail в прошлое в «Steins;Gate»?",
      en: "What everyday appliance is modified into a time machine to send D-Mails in «Steins;Gate»?",
    },
    options: [
      { uz: "Telefon va mikroto‘lqinli pech (PhoneWave)", ru: "Телефон и микроволновка", en: "A cell phone and a microwave oven" },
      { uz: "Televizor va radio", ru: "Телевизор и радио", en: "A TV and a radio" },
      { uz: "Muzlatkich va kompyuter", ru: "Холодильник и компьютер", en: "A refrigerator and a PC" },
      { uz: "Soat va magnitafon", ru: "Часы и магнитофон", en: "A watch and a tape deck" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Laboratoriyadagi «Telefonli mikroto‘lqinli pech» (PhoneWave) tasodifan bananlarni jelga aylantiradi va o‘tmishga SMS yuboradi.",
      ru: "«Мобиловолновка» (PhoneWave) отправляет сообщения в прошлое — именно их называют D-Mail.",
      en: "The PhoneWave (name subject to change) sends text messages back in time as D-Mails.",
    },
  },
  {
    id: "sg-reading-steiner",
    animeRomaji: "Steins;Gate",
    difficulty: 4,
    question: {
      uz: "«Steins;Gate»da dunyo chizig‘i (world line) o‘zgarganda ham oldingi xotiralarni saqlab qoluvchi Okabening qobiliyati nima deb ataladi?",
      ru: "Как называется способность Окабэ сохранять воспоминания при смене мировой линии в «Steins;Gate»?",
      en: "What is Okabe's ability to retain memories across shifting world lines called in «Steins;Gate»?",
    },
    options: [
      { uz: "Reading Steiner", ru: "Reading Steiner (Считывающий Штейнер)", en: "Reading Steiner" },
      { uz: "Time Leap", ru: "Прыжок во времени", en: "Time Leap" },
      { uz: "Divergence Eye", ru: "Глаз дивергенции", en: "Divergence Eye" },
      { uz: "Butterfly Effect", ru: "Эффект бабочки", en: "Butterfly Effect" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Okabe bu qobiliyatni «Reading Steiner» deb nomlaydi — faqat u o‘tmish o‘zgarganini eslab qoladi.",
      ru: "Окабэ называет эту способность «Reading Steiner».",
      en: "Okabe names his memory-retention ability «Reading Steiner».",
    },
  },

  /* ── Haikyuu!! ────────────────────────────────────────────────────────── */
  {
    id: "haikyuu-team",
    animeRomaji: "Haikyuu!!",
    difficulty: 1,
    question: {
      uz: "«Haikyuu!!»da Shoyo Hinata va Tobio Kageyama qaysi maktab voleybol jamoasida o‘ynashadi?",
      ru: "За какую школьную волейбольную команду играют Сёё Хината и Тобио Кагэяма в «Haikyuu!!»?",
      en: "Which high school volleyball team do Shoyo Hinata and Tobio Kageyama play for in «Haikyuu!!»?",
    },
    options: [
      { uz: "Karasuno", ru: "Карасуно", en: "Karasuno High" },
      { uz: "Nekoma", ru: "Некома", en: "Nekoma High" },
      { uz: "Aoba Johsai", ru: "Аоба Дзёсай", en: "Aoba Johsai" },
      { uz: "Shiratorizawa", ru: "Сираторидзава", en: "Shiratorizawa" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "«Qanotsiz qarg‘alar» laqabli Karasuno jamoasi milliy chempionatga qaytish uchun kurashadi.",
      ru: "Команда школы Карасуно (известная как «вороны») борется за возвращение на национальный турнир.",
      en: "Karasuno High, known as the Crows, fights to reclaim its former glory at Nationals.",
    },
  },
  {
    id: "haikyuu-hinata-idol",
    animeRomaji: "Haikyuu!!",
    difficulty: 2,
    question: {
      uz: "«Haikyuu!!»da Shoyo Hinatani voleybolga ilhomlantirgan afsonaviy o‘yinchining laqabi nima edi?",
      ru: "Какое прозвище носил легендарный игрок Карасуно, вдохновивший Хинату в «Haikyuu!!»?",
      en: "What was the nickname of the legendary Karasuno player who inspired Hinata in «Haikyuu!!»?",
    },
    options: [
      { uz: "Kichik Gigant (Little Giant)", ru: "Маленький Гигант", en: "The Little Giant" },
      { uz: "Maydon qiroli", ru: "Король площадки", en: "King of the Court" },
      { uz: "Temir devor", ru: "Железная стена", en: "The Iron Wall" },
      { uz: "Qo‘riqchi xudo", ru: "Бог-хранитель", en: "Guardian Deity" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Bo‘yi past bo‘lishiga qaramay milliy chempionatda porlagan «Kichik Gigant» Hinataning kumiri edi.",
      ru: "Несмотря на невысокий рост, «Маленький Гигант» стал звездой Карасуно и кумиром Хинаты.",
      en: "The Little Giant overcame his short stature to become Karasuno's ace, inspiring Hinata.",
    },
  },
  {
    id: "haikyuu-kageyama-title",
    animeRomaji: "Haikyuu!!",
    difficulty: 3,
    question: {
      uz: "«Haikyuu!!»da Tobio Kageyama o‘rta maktabda xudbin o‘yini sababli qanday laqab olgan edi?",
      ru: "Какое прозвище получил Тобио Кагэяма в средней школе в «Haikyuu!!»?",
      en: "What nickname did Tobio Kageyama earn in middle school in «Haikyuu!!»?",
    },
    options: [
      { uz: "Maydon qiroli (King of the Court)", ru: "Король площадки", en: "King of the Court" },
      { uz: "Kichik Gigant", ru: "Маленький Гигант", en: "Little Giant" },
      { uz: "Buyuk qirol", ru: "Великий Король", en: "The Great King" },
      { uz: "Buzg‘unchi", ru: "Разрушитель", en: "The Crusher" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Jamoadoshlari uning juda tez paslariga yetolmagani uchun uni istehzo bilan «Maydon qiroli» deb atashgan.",
      ru: "Товарищи по команде прозвали его «Королём площадки» за диктаторский стиль игры.",
      en: "His teammates sarcastically called him «King of the Court» for his tyrannical setting.",
    },
  },

  /* ── Bleach ───────────────────────────────────────────────────────────── */
  {
    id: "bleach-zanpakuto",
    animeRomaji: "BLEACH",
    difficulty: 2,
    question: {
      uz: "«Bleach»da Ichigo Kurosakining Zanpakuto (ruh kesuvchi qilichi)ning nomi nima?",
      ru: "Как называется Дзанпакто Ичиго Куросаки в «Bleach»?",
      en: "What is the name of Ichigo Kurosaki's Zanpakuto in «Bleach»?",
    },
    options: [
      { uz: "Zangetsu", ru: "Дзангэцу (Zangetsu)", en: "Zangetsu" },
      { uz: "Senbonzakura", ru: "Сэнбондзакура", en: "Senbonzakura" },
      { uz: "Hyorinmaru", ru: "Хёринмару", en: "Hyorinmaru" },
      { uz: "Kyoka Suigetsu", ru: "Кёка Суйгэцу", en: "Kyoka Suigetsu" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Ichigoning qilichi Zangetsu deb ataladi va uning asosiy hujumi «Getsuga Tenshou»dir.",
      ru: "Меч Ичиго зовут Дзангэцу, а его фирменная техника — Гэцуга Тэнсё.",
      en: "Ichigo's Zanpakuto is Zangetsu, known for its signature Getsuga Tenshou slash.",
    },
  },
  {
    id: "bleach-rukia-giver",
    animeRomaji: "BLEACH",
    difficulty: 1,
    question: {
      uz: "«Bleach»da Ichigo Kurosakiga Shinigami (O‘lim farishtasi) kuchini bergan qiz kim?",
      ru: "Кто передал Ичиго Куросаки силу синигами в начале «Bleach»?",
      en: "Who transfers her Soul Reaper powers to Ichigo Kurosaki at the start of «Bleach»?",
    },
    options: [
      { uz: "Rukia Kuchiki", ru: "Рукия Кучики", en: "Rukia Kuchiki" },
      { uz: "Orihime Inoue", ru: "Орихимэ Иноуэ", en: "Orihime Inoue" },
      { uz: "Yoruichi Shihouin", ru: "Ёруити Сихоин", en: "Yoruichi Shihouin" },
      { uz: "Rangiku Matsumoto", ru: "Рангику Мацумото", en: "Rangiku Matsumoto" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Rukia Kuchiki Hollow hujumidan Ichigoning oilasini qutqarish uchun unga kuchini o‘tkazadi.",
      ru: "Рукия Кучики передала Ичиго свою силу синигами, чтобы спасти его семью от Пустого.",
      en: "Rukia Kuchiki stabbed Ichigo with her Zanpakuto to lend him Soul Reaper powers.",
    },
  },
  {
    id: "bleach-aizen-division",
    animeRomaji: "BLEACH",
    difficulty: 4,
    question: {
      uz: "«Bleach»da Sosuke Aizen xiyonat qilishidan oldin Gotei 13 ning nechanchi otryad kapitani edi?",
      ru: "Капитаном какого отряда Готэй 13 был Соскэ Айзэн до своего предательства в «Bleach»?",
      en: "Which squad of the Gotei 13 did Sosuke Aizen captain before his betrayal in «Bleach»?",
    },
    options: [
      { uz: "5-otryad", ru: "5-й отряд", en: "5th Division" },
      { uz: "3-otryad", ru: "3-й отряд", en: "3rd Division" },
      { uz: "6-otryad", ru: "6-й отряд", en: "6th Division" },
      { uz: "9-otryad", ru: "9-й отряд", en: "9th Division" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Aizen — 5-otryad kapitani, Gin Ichimaru — 3-otryad, Kaname Tosen esa 9-otryad kapitani edi.",
      ru: "Айзэн был капитаном 5-го отряда, Ичимару Гин — 3-го, а Тосэн — 9-го.",
      en: "Aizen captained the 5th Division alongside lieutenant Momo Hinamori.",
    },
  },

  /* ── Vinland Saga ─────────────────────────────────────────────────────── */
  {
    id: "vs-thors-title",
    animeRomaji: "VINLAND SAGA",
    difficulty: 3,
    question: {
      uz: "«Vinland Saga»da Torfinning otasi Tors jangchilarga qanday laqab bilan tanilgan edi?",
      ru: "Под каким прозвищем был известен отец Торфинна Торс в «Vinland Saga»?",
      en: "What was Thorfinn's father Thors famously known as in «Vinland Saga»?",
    },
    options: [
      { uz: "Yomning Trolli (Troll of Jom)", ru: "Тролль из Йомсборга", en: "The Troll of Jom" },
      { uz: "Qizil bo‘ri", ru: "Красный Волк", en: "The Red Wolf" },
      { uz: "Shimoliy ayiq", ru: "Северный Медведь", en: "The Northern Bear" },
      { uz: "Temir bolta", ru: "Железный Топор", en: "The Iron Axe" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Tors Jomsvikinglar orasida tengsiz kuchi sababli «Yomning Trolli» deb nom qozongan edi.",
      ru: "Торс был легендарным воином йомсвикингов по прозвищу Тролль из Йомсборга.",
      en: "Thors earned the legendary title «Troll of Jom» among the Jomsvikings.",
    },
  },
  {
    id: "vs-thors-quote",
    animeRomaji: "VINLAND SAGA",
    difficulty: 2,
    question: {
      uz: "«Vinland Saga»da Tors o‘g‘li Torfinnga «Haqiqiy jangchi» haqida qanday mashhur o‘git beradi?",
      ru: "Какую знаменитую фразу о «настоящем воине» говорит Торс Торфинну в «Vinland Saga»?",
      en: "What famous lesson does Thors tell Thorfinn about being a «true warrior» in «Vinland Saga»?",
    },
    options: [
      { uz: "«Sening hech qanday dushmaning yo‘q»", ru: "«У тебя нет врагов»", en: "«You have no enemies»" },
      { uz: "«Faqat kuchlilar omon qoladi»", ru: "«Выживает только сильнейший»", en: "«Only the strong survive»" },
      { uz: "«Qasos — jangchining sharafi»", ru: "«Месть — честь воина»", en: "«Revenge is a warrior's honor»" },
      { uz: "«Hech qachon qilichingni tashlama»", ru: "«Никогда не выпускай меч»", en: "«Never drop your sword»" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "«Hech kimning dushmani yo‘q» — «Vinland Saga»ning asosiy falsafiy g‘oyasi.",
      ru: "«У тебя нет врагов. Ни у кого нет врагов» — главная мысль «Vinland Saga».",
      en: "«You have no enemies. No one has any enemies» is the central philosophy of «Vinland Saga».",
    },
  },

  /* ── Mob Psycho 100 ───────────────────────────────────────────────────── */
  {
    id: "mob-reigen-agency",
    animeRomaji: "Mob Psycho 100",
    difficulty: 2,
    question: {
      uz: "«Mob Psycho 100»da Mobning ustozi Arataka Reigen boshqaradigan idora qanday nomlanadi?",
      ru: "Как называется агентство Аратака Рейгена в «Mob Psycho 100»?",
      en: "What is the name of Arataka Reigen's consultation office in «Mob Psycho 100»?",
    },
    options: [
      { uz: "Ruhlar va shunga o‘xshashlar (Spirits and Such)", ru: "Консультация по духам и прочему", en: "Spirits and Such Consultation Office" },
      { uz: "Ekstrasenslar klubi", ru: "Клуб экстрасенсов", en: "Psychic Club" },
      { uz: "Yorozu-ya", ru: "Ёродзуя", en: "Yorozuya" },
      { uz: "Qora qarg‘a", ru: "Чёрный ворон", en: "Black Crow Agency" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Firibgar, ammo mehribon ustoz Reigen «Spirits and Such» idorasida Mobga soatiga arzimas pul to‘lab ishlatadi.",
      ru: "Рейген держит контору «Консультация по духам и прочему» и нанимает Моба на подработку.",
      en: "Reigen runs the Spirits and Such Consultation Office and hires Mob part-time.",
    },
  },
  {
    id: "mob-club",
    animeRomaji: "Mob Psycho 100",
    difficulty: 3,
    question: {
      uz: "«Mob Psycho 100»da Shigeo (Mob) jismoniy jihatdan kuchayish uchun maktabda qaysi klubga qo‘shiladi?",
      ru: "В какой школьный клуб вступает Сигэо (Моб), чтобы стать физически сильнее в «Mob Psycho 100»?",
      en: "Which school club does Mob join to improve his physical fitness in «Mob Psycho 100»?",
    },
    options: [
      { uz: "Tanani chiniqtirish klubi (Body Improvement Club)", ru: "Клуб совершенствования тела", en: "Body Improvement Club" },
      { uz: "Telepatiya klubi", ru: "Клуб телепатии", en: "Telepathy Club" },
      { uz: "Yengil atletika klubi", ru: "Клуб лёгкой атлетики", en: "Track and Field Club" },
      { uz: "Karate klubi", ru: "Клуб карате", en: "Karate Club" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Bodibilderlar jamoasi — Tanani chiniqtirish klubi Mobni chin dildan qo‘llab-quvvatlaydi.",
      ru: "Дружелюбные качки из Клуба совершенствования тела становятся верными друзьями Моба.",
      en: "The supportive athletes of the Body Improvement Club warmly welcome Mob.",
    },
  },

  /* ── Dr. STONE ────────────────────────────────────────────────────────── */
  {
    id: "drstone-years",
    animeRomaji: "Dr. STONE",
    difficulty: 2,
    question: {
      uz: "«Dr. STONE»da toshga aylangan Senku Ishigami taxminan necha yildan keyin uyg‘onadi?",
      ru: "Спустя примерно сколько лет пробуждается окаменевший Сэнку Исигами в «Dr. STONE»?",
      en: "Roughly how many years pass before Senku Ishigami breaks free from petrification in «Dr. STONE»?",
    },
    options: [
      { uz: "3700 yil", ru: "3700 лет", en: "3,700 years" },
      { uz: "1000 yil", ru: "1000 лет", en: "1,000 years" },
      { uz: "500 yil", ru: "500 лет", en: "500 years" },
      { uz: "10 000 yil", ru: "10 000 лет", en: "10,000 years" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "Senku tosh ichida hushini yo‘qotmay soniyalarni sanab yotadi va 3700 yildan keyin uyg‘onadi.",
      ru: "Сэнку не терял сознания в камне и считал секунды на протяжении 3700 лет.",
      en: "Senku counted every second while petrified for 3,700 years.",
    },
  },
  {
    id: "drstone-revival-fluid",
    animeRomaji: "Dr. STONE",
    difficulty: 3,
    question: {
      uz: "«Dr. STONE»da toshga aylangan odamlarni tiriltiruvchi suyuqlik (Revival Fluid) asosan qaysi ikki moddadan tayyorlanadi?",
      ru: "Из каких двух компонентов в основном состоит «жидкость оживления» в «Dr. STONE»?",
      en: "What two main ingredients make up the Revival Fluid used to depetrify people in «Dr. STONE»?",
    },
    options: [
      { uz: "Azot kislotasi va spirt (etanol)", ru: "Азотная кислота и спирт", en: "Nitric acid and alcohol" },
      { uz: "Oltingugurt kislotasi va tuz", ru: "Серная кислота и соль", en: "Sulfuric acid and salt" },
      { uz: "Simob va ohak", ru: "Ртуть и известь", en: "Mercury and lime" },
      { uz: "Yod va shakar", ru: "Йод и сахар", en: "Iodine and sugar" },
    ],
    correctIndex: 0,
    explanation: {
      uz: "G‘ordagi ko‘rshapalak guanosidan olingan azot kislotasi va uzum sharobidan distillangan spirt — Nital eritmasi.",
      ru: "Сэнку смешивает азотную кислоту из пещеры летучих мышей и дистиллированный спирт.",
      en: "Senku combines nitric acid from bat guano with distilled alcohol to create the Revival Fluid.",
    },
  },
];
