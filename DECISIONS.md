# Anime Quiz — qabul qilingan qarorlar (DECISIONS)

Ushbu hujjat loyiha davomida qabul qilingan muhim texnik qarorlar, sabablar va muqobillarni qayd etadi.
Har bir bosqich yakunida yangilanadi.

---

## 0. Umumiy

| Mavzu | Qaror | Sabab / muqobil |
| --- | --- | --- |
| Stack | Next.js 15 (App Router) + React 19 + strict TypeScript | Spec talabi; Server Components orqali maxfiy ma’lumot klientga chiqmaydi |
| Paket tizimi | npm, `"type": "module"` | Windows muhitida `npm.cmd`/`npx.cmd` ishlatiladi |
| UI | Tailwind CSS v4 + shadcn/ui uslubidagi Radix komponentlari | Mobile-first, dark/light, oson kengaytiriladigan |
| i18n | `next-intl` v4, `uz` (default) / `ru` / `en`, URL prefiksi (`/uz`, `/ru`, `/en`) | Barcha matnlar `src/messages/*.json` da; parity testi mavjud |
| DB | PostgreSQL 18 + Prisma 6 | Lokal klaster `.local/pgdata`, port `5434`, trust auth (faqat dev) |
| Vaqt zonasi | `Asia/Tashkent` (UTC+5) kunlik sana/streak uchun | `src/lib/game/seed.ts` dagi yordamchilar |

---

## 1–2. Poydevor va ma’lumotlar

- **Manba:** AniList GraphQL (asosiy). Ingest natijasi: **1000 anime**, **5823 personaj** (`data/anime.json`, `data/characters.json` snapshotlari).
- **Nima uchun aynan 1000/5000:** spec minimal talabi; AniList rate-limitiga moslab sahifalab olingan.
- **Personaj rasmlari** AniList CDN havolasidan olinadi; `Character.imageUrl` saqlanadi. Rasm ochilish bosqichlari `src/lib/game/character-image.ts` da `sharp` bilan dinamik yaratiladi (1–3 bosqich: kuchliroq blur + zoom + qoraytirish; 4 = original).
- **Xavfsizlik:** rasm URL’i klientga to‘g‘ridan-to‘g‘ri berilmaydi — HMAC imzolangan token (`/api/images/character/<token>`), 2 soat TTL. Token ichida `characterId`, `level`, `exp`; imzo `AUTH_SECRET` (yoki `OPENING_SIGNING_SECRET`) bilan.
- **Qidiruv:** `/api/search/anime?q=...`, `/api/search/characters?q=...` — har biri Zod validatsiyali, `limit` 1..8. Anime qidiruvida `pg_trgm` indekslari ishlatiladi.
- **Prisma jadval nomlari** `snake_case` (`@@map`), maydonlar `camelCase`; raw SQL yozilsa qo‘lda moslashtiriladi.

---

## 3. Autentifikatsiya va profil

- **Auth.js v5 (beta)** + `@auth/prisma-adapter`, JWT session strategiyasi.
- **Google/Discord** faqat mos env credentiallar mavjud bo‘lsa yoqiladi (`src/lib/auth/providers.ts`). Hozircha credential yo‘q, shuning uchun UI’da ular ko‘rinmaydi.
- **Demo login** (`ENABLE_DEMO_LOGIN=true`) faqat dev/demo uchun: email + ism bilan kiradi. OAuth akkauntni (`accounts.length > 0`) demo login egallab ololmaydi.
- **Admin:** `ADMIN_EMAILS` ro‘yxatidagi emaillar `ADMIN` roliga ega bo‘ladi (`admin@aniquestuz.com`).
- `getCurrentUser()` har so‘rovda rolni DB’dan qayta o‘qiydi (JWT’dagi eski rolga ishonilmaydi).
- **Mehmon natijalari:** `localStorage` (`animequiz:guestSessions`, `animequiz:guestResults`). Login qilingach `/api/me/claim` faqat **tugallangan**, `userId=null` va `mode != daily` sessiyalarni hisobga oladi (daily challenge qayta o‘ynash mumkin emas).

---

## 4. O‘yin yadrosi

### 4.1 Maxfiylik
- `GameRound.payload` — klientga ko‘rsatiladigan maydonlar (savol, variantlar, rasm/audio token URL).
- `GameRound.meta` — **faqat server uchun**: to‘g‘ri javob, aliaslar, izoh, `characterId`, `animeTitle`, `openingId`, qo‘shiq/artist.
- `buildPublicRound()` faqat `payload` + imzolangan URL qaytaradi; `meta` hech qachon klientga chiqmaydi.
- Javob tekshiruvi va vaqt hisobi faqat serverda (`answerGameRound` `rawElapsed = now - servedAt`).

### 4.2 Raund turlari va qoidalar
| Tur | Vaqt | Urinish | Yordam | Izoh |
| --- | --- | --- | --- | --- |
| Character | 30 s | 3 | 3 ta (janr → yil → birinchi harf + uzunlik) | Har noto‘g‘ri urinish yoki yordam rasmni bir daraja ochadi (maks. 3); to‘g‘ri javobda rasm to‘liq ochiladi (4) |
| Trivia | 20 s | 1 | — | 4 variant; klient `optionId` yuboradi, to‘g‘ri javob `meta` da |
| Opening | 45 s | 1 | 3 ta bosqich (3→6→10→15 s) | Har bosqichda parcha uzayadi, ball koeffitsienti pasayadi; ixtiyoriy qo‘shiq nomi bonusi |

- **Character noto‘g‘ri urinish (urinishlar tugamagan):** raund tugamaydi (`finishedRound:false`), keyingi raund **ochilmaydi** (`nextRound:null`), rasm ochiladi, `attemptsLeft` qaytadi. Bu Stage 4 smoke-testida topilgan xato edi — `engine.ts` da tuzatildi.
- **Daily sessiya** `mode: "daily"` bo‘lsa ham har bir raund `kind` (character/trivia/opening) saqlaydi.

### 4.3 Ballash (`src/lib/game/scoring.ts`)
- `base = 100 × qiyinlik koeffitsienti` (1: 1.0, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2.0).
- Yordam jarimati: har biri −20%, maks. −60% (openingda qo‘llanilmaydi).
- Tezlik bonusi: 0…+30% (qolgan vaqt nisbatiga proporsional).
- Opening bosqich koeffitsienti: 3s=1.0, 6s=0.8, 10s=0.65, 15s=0.5.
- `score = round(base × (1 − penalty) × (1 + bonus) × stageFactor)`.
- `XP = floor(totalScore / 10)`; `level = floor(sqrt(xp / 50))`.
- **Shubhali tez javob:** character/trivia <300 ms, opening <450 ms — bayroq (`suspicious`) qo‘yiladi va klientga xabar beriladi, lekin MVP’da ball nolga tushirilmaydi (keyingi anti-cheat bosqichlari uchun signal).

### 4.4 Fuzzy javob tekshiruvi (`src/lib/game/verify.ts`)
- Normalizatsiya: NFKD, diakritiklar olib tashlanadi, lowercase, apostrof/ tinish belgilari bo‘sh joyga aylantiriladi, ko‘p bo‘shliqlar birlashtiriladi.
- Aliaslar filtrlash: bir so‘zli taxalluslar faqat kanonik bitta so‘z bo‘lsa yoki kanonikning tokeni bo‘lsa qabul qilinadi (masalan, "Kill" kabi shovqinli taxalluslar chiqarib tashlanadi).
- Tokenlar teskari tartibda ham solishtiriladi (`Luffy Monkey` ↔ `Monkey Luffy`).
- `pg_trgm` `similarity ≥ 0.85` (DB mavjud bo‘lsa SQL, bo‘lmasa sof JS bigramma o‘xshashligi) + Levenshtein: ≥5 belgili so‘zlar uchun ≤1, ≥10 belgili so‘zlar uchun ≤2 xato (o‘xshashlik ≥0.85 sharti bilan).
- 30+ fuzzy holat unit testlar bilan qoplangan (`tests/unit/verify.test.ts`).

### 4.5 Rate limiting
- `src/lib/rate-limit.ts`: Upstash Redis mavjud bo‘lsa u ishlatiladi, aks holda in-memory sliding window.
- Limitlar (daqiqada, foydalanuvchi yoki IP bo‘yicha): create 40, answer 240, hint 120, finish 60.

---

## 5. Character mode UI (Stage 5)

- **Sahifa:** `/[locale]/play/character` — server component sarlavha + `<CharacterPlay />` klienti.
- **Bosqichlar:** `setup` → `playing` → `results` bitta klient komponentda; natijadan keyin "Yana o‘ynash" setupga qaytaradi.
- **Setup:** qiyinlik 1–5 (koeffitsient bilan), raundlar 10/15/20, `POST /api/games` (`mode: "character"`), Zod xatolari `errors.<code >` orqali tarjima qilinadi.
- **O‘yin ekrani:** imzolangan rasm (blur/zoom bosqichi yorlig‘i bilan), taymer (`RoundTimer`), autocomplete (`AutocompleteInput`, `/api/search/characters`), yordam tugmasi va chiplar, noto‘g‘ri urinishda sariq banner + rasm yangilanishi, raund tugagach natija kartasi (to‘g‘ri javob, anime nomi, ball) va "Keyingi raund"/"Yakunlash".
- **Taymer:** `servedAt` bo‘yicha soat farqi kompensatsiya qilinadi (mijoz soati noto‘g‘ri bo‘lsa ham); vaqt tugaganda bo‘sh javob yuboriladi, server `timedOut` deb belgilaydi. Tarmoq xatosi bo‘lsa foydalanuvchi qayta yuborishi mumkin — baribir server vaqtni tekshiradi.
- **Klaviatura:** Enter — javob yuborish; natija ekranida Enter — keyingi raund/yakunlash (focus tugmada bo‘lsa native click, aks holda global `keydown`).
- **Natijalar:** umumiy ball, to‘g‘ri javoblar, aniqlik, XP, daraja, "Yangi daraja!" (agar level oshgan bo‘lsa), motivatsion xabar, raundlar jadvali (to‘g‘ri javob, sarflangan vaqt). Mehmon uchun natija `localStorage` ga yoziladi va login taklif qilinadi; a’zo uchun XP/daraja serverda `UserStats` ga qayta hisoblanadi (`recalculateUserStats`).
- **Erta chiqish:** `confirm()` orqali tasdiqlanadi; sessiya serverda `active` holida qoladi (keyinchalik `abandoned` mexanizmi qo‘shilishi mumkin).

### Runtime tekshiruvlari
- `.local/test-character-game.mjs`: mehmon sifatida 10 raund to‘liq o‘ynaldi — start javobida javob/anime nomi yo‘q, hintlar 1–3 ishlaydi, 4-hint `400 hintLimit`, noto‘g‘ri urinishdan keyin `nextRound:null`, 10 raund yakunida `summary` (score 1831, xp 183, 10/10).
- `.local/test-member-game.mjs`: demo login (cookie) → 5 raundlik o‘yin → `/api/me` statistikasi: `xp 0→65`, `level 1`, `totalGames 1`, `highScore 650` (DB `user_stats` da saqlangan).

---

## 6. Trivia banki, admin panel va AI qoralama generatori (Stage 6)

### 6.1 Savollar banki
- **Generatsiya:** `scripts/generate-questions.ts` (`npm run questions:generate [-- --force]`) — 1000 anime metadata’sidan shablon asosida savollar yasaydi. Har bir savol 4 variantli, bitta to‘g‘ri javob, izohli; `status: "draft"` emas, **bevosita `approved`** (kontent qo‘lda ko‘rib chiqilgan deb hisoblanadi, admin panelda tahrirlash/o‘chirish mumkin).
- **Hajm (dastlabki holat; hozirgisi — §12):** **1137 savol** — 379 tadan `uz` / `ru` / `en`. Har bir tilda bir xil mavzu qamrovi; `dedupeKey` bo‘yicha idempotent (`--force` bo‘lmasa mavjud savollar qayta yaratilmaydi; `--force` mavjudlarini yangilaydi, status saqlanadi).
- **Shablonlar:** `src/lib/trivia/templates.ts` — janr, chiqish yili, rejissyor/studia, asosiy qahramon, opening/ending, manba (manga/light novel/original) kabi turlar; har bir shablon deterministik variant generatsiyasi va izoh beradi. Unit testlar: `tests/unit/trivia-templates.test.ts`.
- **Nima uchun alohida `uz`/`ru`/`en` qatorlari:** savol matni va variantlari tilda farq qiladi; `Question.locale` bo‘yicha tanlanadi. Daily challenge `picksByLocale` orqali trivia savollarini tilga moslaydi (character/opening hamma tilda bir xil).

### 6.2 Admin API
- Guard: `requireAdmin()` (`src/lib/auth/admin-guard.ts`) — sessiya + DB dagi rol `ADMIN` bo‘lishi shart; barcha admin route’lar `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `Cache-Control: no-store`.
- `GET /api/admin/questions?status=pending|draft|approved|rejected|all&locale=&category=&q=&page=&limit=` — filtrlab sahifalash (`status=pending` = `draft`), javobda `items, total, page, limit, stats { draft, approved, rejected, openReports }`; `POST /api/admin/questions` — yangi savol (Zod: `text`, `explanation`, `category`, `difficulty` 1–5, `locale`, `status`, `animeId?`, 4 ta `options` har birida `isCorrect`, aynan bittasi `true`; `source: "manual"`, `createdBy`).
- `PATCH /api/admin/questions/[id]` — tahrirlash yoki faqat statusni o‘zgartirish (`approve`/`reject`/`draft`); `DELETE /api/admin/questions/[id]` — o‘chirish (cascade `options`).
- `GET /api/admin/reports?status=` va `PATCH /api/admin/reports/[id]` — hisobotlarni ko‘rish va `open|resolved|dismissed` holatiga o‘tkazish (Stage 10 da qo‘shilgan).

### 6.3 Admin UI
- `/[locale]/admin` — server component `requireAdmin()` tekshiradi; admin bo‘lmagan foydalanuvchiga "faqat administratorlar uchun" xabari (sahifa 200 bilan qaytadi, lekin ma’lumot ko‘rinmaydi — `notFound()` emas, chunki UX uchun aniq xabar beriladi).
- Tablar: **Tasdiqlash kutilmoqda** (`pending`), **Savollar** (qidiruv + status filtri + tahrirlash/o‘chirish), **Yangi savol** (`AdminQuestionForm` — anime qidiruvi orqali bog‘lash, 4 variant, to‘g‘ri variant radio, status tanlash), **Hisobotlar** (Stage 10).
- Tahrirlash formasi `AdminQuestionForm` ga `editing` prop bilan beriladi; saqlashdan keyin ro‘yxat `router.refresh()` orqali yangilanadi.

### 6.4 AI qoralama generatori
- `scripts/ai-draft-questions.ts` (`npm run questions:draft -- --count N --locale uz --dry`):
  - `OPENAI_API_KEY` bo‘lsa OpenAI-mos Chat Completions API orqali savol qoralamalari yaratiladi (JSON sxema: text, explanation, 4 options, correctIndex, category, difficulty, animeTitle).
  - Kalit bo‘lmasa **deterministik metadata-generator** ishlaydi: indeks > 300 bo‘lgan animelar orasidan tanlab, `status: "draft"` savollar yozadi (admin ko‘rib chiqishi uchun). `--dry` DB ga yozmaydi.
- Nima uchun `draft`: AI yoki metadata’dan yasalgan savollar to‘g‘ridan-to‘g‘ri o‘yinga tushmaydi — admin tasdiqlagach `approved` bo‘ladi.

### 6.5 Runtime tekshiruvlari
- `.local/test-admin-api.mjs`: ruxsatsiz 401/403, savol yaratish → tahrirlash → tasdiqlash → o‘chirish, hisobotlar.
- `.local/ui-admin.mjs`, `.local/ui-trivia.mjs`, `.local/test-trivia-api.mjs`: admin UI va trivia oqimi brauzerda tekshirildi.

---

## 7. Daily challenge (Stage 7)

- **Jadval:** `DailyChallenge` (`date` `@db.Date` unique, `seed`, `config` JSON) va `DailyEntry` (`@@unique([challengeId, userId])` — bir foydalanuvchi bir kunga bitta urinish, DB darajasida kafolat).
- **Seed:** `seed = sha256("anime-quiz:daily:" + date)` (32 hex). Sana `Asia/Tashkent` (UTC+5) bo‘yicha `YYYY-MM-DD`.
- **Tanlov:** 5 raund — `[character, character, opening, trivia, trivia]`. Har bir tur uchun nomzodlar `id` bo‘yicha saralanib, seed’dan deterministik PRNG (`mulberry32` uslubidagi hash) bilan tanlanadi. Trivia savoli tilga bog‘liq — `config.picks` (uz) va `config.picksByLocale` (ru/en) saqlanadi; character va opening barcha tillarda bir xil. Shu sabab ikki foydalanuvchi bir xil savollarni oladi (tilidan qat’i nazar bir xil raund turlari va bir xil character/opening).
- **Cron:** `GET|POST /api/cron/daily`, `Authorization: Bearer $CRON_SECRET` (`isAuthorizedCron`), ixtiyoriy `?date=YYYY-MM-DD`. Idempotent: mavjud challenge qaytariladi (`created:false`). Javob: `{ ok, date, created, picks:[{kind}] }`. Vercel Cron: `vercel.json` → `0 19 * * *` UTC = 00:00 Asia/Tashkent.
- **Boshlash:** `POST /api/daily/start` — faqat login qilgan foydalanuvchi; `DailyEntry` mavjud bo‘lsa **409 `dailyAlreadyPlayed`**; faol daily sessiya bo‘lsa qayta ishga tushirilmaydi, o‘sha sessiya davom ettiriladi (reload-safe). Sessiya seed’i `${challenge.seed}:${userId}` — trivia variantlari har foydalanuvchida aralashtiriladi, lekin savollar bir xil.
- **Streak:** `UserStats.lastPlayedDate` (`@db.Date`) Tashkent sanasi bilan solishtiriladi (`computeNextStreak`): bugun = o‘zgarishsiz, kecha = +1, uzilish = 1 ga tushadi; `bestStreak = max(bestStreak, currentStreak)`. `recordDailyCompletion` `finalizeSessionTx` ichida, `recalculateUserStats` dan oldin ishlaydi.
- **Status API:** `GET /api/daily` → `{ date, played, share? { score, rank, totalPlayers, grid, pattern, currentStreak }, stats: { currentStreak, bestStreak, dailyCompleted }, daily: { ... } }`.
- **Share:** emoji grid 5 belgi (🟩 to‘g‘ri / 🟥 xato / ⬛ bo‘sh), matn `buildShareText` orqali (to‘g‘ri javob soni, ball, streak) — 3 tilda. OG rasm: `GET /api/daily/share/[date]?score=&streak=&pattern=` (`next/og`, 1200×630, `Cache-Control: public, max-age=300, s-maxage=3600`). Grid `Array.from(grid)` bilan render qilinadi (surrogate juftliklar buzilmasligi uchun).
- **Sana formati:** `formatLongDate(isoDate, locale)` (`src/lib/utils.ts`) — statik oy nomlari bilan, `Intl` oy nomlarisiz; Node (full-ICU) va Chromium o‘rtasidagi hydration mismatch (“20-dekabr” vs “M12 20”) tuzatildi.
- **Testlar:** `tests/unit/daily.test.ts` (seed determinizmi, streak mantiqi); `.local/test-daily-leaderboard-api.mjs` (ikki foydalanuvchi bir xil savollar, ikkinchi urinish 409, streak yangilanishi, share, OG).

---

## 8. Leaderboard (Stage 8)

- **Ball manbasi:** har bir scope uchun Tashkent oynasidagi **tugallangan** `GameSession.score` yig‘indisi: `daily` — bugun, `weekly` — oxirgi 7 kun (rolling), `all` — barcha vaqt. ISO hafta emas, rolling 7 kun tanlandi — foydalanuvchi uchun tushunarli va daily bilan uyg‘un.
- **Saqlash:** Upstash Redis mavjud bo‘lsa sorted setlar: `lb:daily:<date>`, `lb:weekly:<date>`, `lb:all` (TTL: daily 48s, weekly 9 kun, all — yo‘q). Redis bo‘lmasa `globalThis` xotiradagi sorted map’lar (lokal dev/test uchun). Ikkalasi ham DB’dan to‘liq qayta qurilishi mumkin: `npm run leaderboard:rebuild` yoki Redis kalitlari yo‘qligida `ensureRedis` avtomatik qayta quradi.
- **Sinxronizatsiya:** `finishGame` commit’idan keyin `onSessionFinished(sessionId)` → `syncUserToLeaderboard(userId)` — foydalanuvchining scope jamlarini DB’dan qayta hisoblab xotira/Redisga yozadi. Shu sabab natija o‘yin tugashi bilan **darhol** reytingda ko‘rinadi.
- **Tartib:** `score desc, userId asc` (deterministik tie-break); 0 ballli foydalanuvchilar ro‘yxatga kirmaydi.
- **API:** `GET /api/leaderboard?scope=daily|weekly|all&limit=` → `{ scope, period, items, me, total, limit, updatedAt, backend }`. `me` — so‘rov yuborgan foydalanuvchi (login bo‘lsa) o‘z o‘rni va balli; u `items` da ham, undan tashqarida ham bo‘lishi mumkin (`me` har doim to‘ldiriladi agar ball > 0 bo‘lsa). Noto‘g‘ri scope → 400.
- **UI:** `/[locale]/leaderboard?scope=` — tablar (`Kunlik`, `Haftalik`, `Umumiy`), podium (top-3), ro‘yxat, o‘z qatori (`Siz` badge), bo‘sh holat, yangilash tugmasi; tab almashganda `fetch('/api/leaderboard?scope=...', {cache:'no-store'})` va `history.replaceState` URL’ni yangilaydi.
- **Testlar:** `.local/test-daily-leaderboard-api.mjs` — natija darhol ko‘rinishi, `me`, rebuild, scope’lar; Playwright `tests/e2e/leaderboard.spec.ts` — API < 1s (isitishdan keyin ~25–80 ms), tablar, 400, mobil overflow.

---

## 9. Opening mode (Stage 9)

- **Ingest:** `scripts/ingest-openings.ts` (`npm run ingest:openings [-- --force]`) — AnimeThemes API’dan top-20 anime openinglari; API 503 qaytgani uchun retry/backoff va **lokal ffmpeg sintetik fallback** ishlaydi (`source: "local-synthetic"`, `clipKey: "local:<hash>.mp3"`). Har bir parcha 15 soniya, `ffmpeg-static` bilan kesiladi/yaratiladi. R2 env sozlangan bo‘lsa `clipKey: "r2:<hash>.mp3"` ga yuklanadi. Hozir **20 ta `ready` opening** mavjud.
- **Xavfsizlik:** audio URL’i klientga to‘g‘ridan-to‘g‘ri berilmaydi — HMAC token `/api/audio/opening/<token>` (`t:"aud", oid, sec, exp`, 2 soat TTL; `OPENING_SIGNING_SECRET || AUTH_SECRET`). URL’da anime nomi yo‘q; token ichida ham faqat opening ID, soniya va muddat. Route HTTP Range so‘rovlarini qo‘llab-quvvatlaydi (206/416), lokal fayllar hash nomi bilan `.local/audio/openings/` dan beriladi, R2 klipi esa 120 s muddatli presigned URL’ga 302 qilinadi, tashqi manba (AnimeThemes CDN) proxy orqali uzatiladi — manba URL klientga chiqmaydi.
- **Bosqichlar:** `revealLevel 0..3` → 3 / 6 / 10 / 15 soniya. Bosqich `POST /api/games/[id]/hint` (`{ roundNo }`) orqali ochiladi: character raundda yordam, opening raundda keyingi bosqich (`hintLimit` 400 — oxirgi bosqichda). Har bosqichda ball koeffitsienti 1.0 / 0.8 / 0.65 / 0.5; `sec` imzolangan token ichida bo‘ladi va `AudioSnippetPlayer` shu soniyada to‘xtaydi. Noto‘g‘ri javob yoki vaqt tugashi raundni yakunlaydi (bitta urinish, 45 s).
- **Javob:** anime nomi autocomplete (`/api/search/anime`) + ixtiyoriy qo‘shiq nomi bonusi (`bonusCorrect`); natijada `songTitle`, `artist`, `revealLevel`, `source` izoh sifatida qaytariladi.
- **UI:** `/[locale]/play/opening` + `AudioSnippetPlayer` (3→15 s progress, ijro/to‘xtatish/qayta), bosqich tugmasi, autocomplete, bonus maydoni; `opening.audioNotConfigured` / `opening.autoplayBlocked` xabarlari.
- **Testlar:** `.local/ui-stage789.mjs` (bosqichlar 3→6→10→15, token kalitlari `exp,oid,sec,t`), Playwright `tests/e2e/game-opening.spec.ts`.

---

## 10. i18n, SEO, a11y, xavfsizlik (Stage 10)

- **i18n:** barcha matnlar `src/messages/{uz,ru,en}.json`; `src/global.d.ts` typed messages (`Messages = typeof uz.json`), `tests/unit/messages.test.ts` uchta fayl kalitlari bir xilligini tekshiradi. Yangi kalit qo‘shilsa 3 tilga ham qo‘shilishi shart.
- **SEO:** `generateMetadata` har sahifada (title template `%s · Anime Quiz`, description, canonical, `hreflang` uchun `alternates.languages`), `src/app/opengraph-image.tsx` (1200×630 PNG), `src/app/icon.svg`, `robots.ts`, `sitemap.ts` (3 til × 8 yo‘l), `manifest.ts`.
- **Middleware:** `src/middleware.ts` matcher `"/((?!api|_next|_vercel|opengraph-image|.*\\..*).*)"` — `/opengraph-image` next-intl redirect’iga tushmasligi uchun.
- **A11y:** `main#main`, skip-link, bitta `h1` har sahifada, barcha tugmalarda accessible nom, `aria-live` feedback, `role="status"`, `role="img"` + `aria-label` (emoji grid), fokus ko‘rinishi (`focus-visible:ring`), klaviatura (Enter, 1–4).
- **Rate limiting:** `/api/games/*` (create 40, answer 240, hint 120, finish 60 / min), `/api/reports` 10 / min; `rateLimitHeaders` (Retry-After, X-RateLimit-*).
- **Hisobotlar:** `POST /api/reports` (mehmon ham yuborishi mumkin, 10/min) — `targetType: character|question|opening|round`, `reason: wrongImage|wrongQuestion|wrongAnswer|audioIssue|other`, `details ≤ 500`; `ReportButton` dialog’i character/trivia/opening/daily feedback ekranlarida (`targetId = "${session.id}:${round.roundNo}"`). Admin panelda sabab kodlari tarjima qilinadi.
- **Huquqiy sahifalar:** `/[locale]/privacy`, `/[locale]/terms` (har birida 6 bo‘lim, `legal.*` kalitlari), footer’da havolalar.
- **404:** `src/app/layout.tsx` pass-through (root `not-found.tsx` kompilyatsiyasi uchun), `src/app/not-found.tsx` (uch tilda, `next/link` bilan) va `src/app/[locale]/not-found.tsx`.
- **Xatolik chegaralari:** `src/app/[locale]/error.tsx` (i18n `errors.boundaryTitle/boundaryDescription/goHome` + `common.retry`), `src/app/global-error.tsx` (statik uch tilda).
- **Analitika/monitoring:** `src/components/analytics.tsx` — `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` yoki `NEXT_PUBLIC_POSTHOG_KEY` bo‘lsa script yuklanadi, aks holda hech narsa; `src/lib/monitoring.ts` — `SENTRY_DSN`/`NEXT_PUBLIC_SENTRY_DSN` bo‘lsa Sentry Envelope API’ga yuboradi, `src/instrumentation.ts` `onRequestError` server xatolarini ushlaydi. SDK qo‘shilmadi — paket hajmi va build barqarorligi uchun yengil yechim.
- **E2E:** Playwright (`playwright.config.ts`, `tests/e2e/*.spec.ts`) — home/SEO/theme/locale, character, trivia, opening, daily, leaderboard, admin, a11y/mobil. `webServer` mavjud serverni qayta ishlatadi (`reuseExistingServer: true`), CI’da `PLAYWRIGHT_WEB_SERVER_COMMAND="npm run start"`.
- **Lighthouse:** mobil strategiya, production build (`npm run build && npm run start`) ustida o'lchanadi; natijalar `HANDOVER.md` da.
- **Lighthouse optimizatsiyalari:** birinchi o'lchov 71 (TBT 1.5 s, Style & Layout 2.4 s). `blur-3xl`/`backdrop-blur` qatlamlari statik radial gradientlarga almashtirildi (`.bg-hero-glow`), `.glass` blur faqat `min-width: 768px` da, `text-rendering: optimizeLegibility` olib tashlandi, Sonner `<Toaster>` `next/dynamic` (`ssr: false`) orqali alohida chunkda (`src/components/themed-toaster.tsx`). Natija: bosh sahifa 96–99, barcha sahifalar ≥ 96, accessibility 100. Mehmon profili hero'si SSR'dan chiqadi (`guest-profile.tsx`) — LCP 3.5 s → 0.8 s. O'lchovlar CPU yuklamasiga sezgir (bir xil build 70–99 oralig'ida o'lchangan), shuning uchun tinch muhitda o'lchash tavsiya etiladi.

---

## 11. Deploy va operatsion tayyorgarlik (Stage 11)

- **Vercel + Neon + Upstash + R2:** barcha maxfiy kalitlar env orqali (`.env.example` to‘liq ro‘yxat); `vercel.json` cron `0 19 * * *` → `/api/cron/daily` (Vercel `CRON_SECRET` ni `Authorization: Bearer` sifatida yuboradi).
- **Migratsiyalar:** `npm run db:deploy` (`prisma migrate deploy`) builddan oldin yoki Vercel build command’da; `npm run build` = `prisma generate && next build`.
- **Kunlik zaxira nusxa:** `npm run db:backup` (`scripts/backup-db.ts`, `pg_dump | gzip`, `backups/` papkasi, oxirgi 14 nusxa) + `.github/workflows/backup.yml` (har kuni 19:30 UTC, `DATABASE_URL` secret, artifact 30 kun). `backups/` `.gitignore` da.
- **CI:** `.github/workflows/ci.yml` — lint, typecheck, unit testlar (Prisma generate bilan).
- **Sentry/Plausible/PostHog:** env o‘rnatilganda avtomatik yoqiladi (yuqoriga qarang); o‘rnatilmasa ilova ishlashiga ta’sir qilmaydi.
- **Production smoke:** `npm run build` → `npm run start` → to‘liq o‘yin sikli (character/trivia/opening/daily), cron chaqiruvi (`POST /api/cron/daily` `Authorization: Bearer $CRON_SECRET`), leaderboard.

---

## 12. Savollar sifati va raundlar (2026-12-22)

- **Original savollar:** syujet savollari noldan yozilgan (`src/lib/trivia/lore/`). Tayyor viktorina saytlari (masalan, animequiz.net) o‘z savollariga egalik huquqini e’lon qiladi, shuning uchun ularning matni ko‘chirilmagan.
- **Format:** `[qiyinlik, uz, ru, en, [variantlar]]`, birinchi variant to‘g‘ri (o‘yinda aralashtiriladi). Variant: `"Nom"`, `"latin|ru"` yoki `"uz|ru|en"`. `dedupeKey = lore:<franshiza>:<sha1(en)>:<til>`, `source: curated`, `category: plot`.
- **Franshizalar:** `franchises.ts` 36 ta mashhur franshizani DB’dagi fasl va film nomlari bilan bog‘laydi — bitta animeni tanlash butun franshiza bo‘yicha savol beradi. Anime tanlanganda «qaysi animedan?» turidagi savollar (`gen:character-anime`, `music`) chiqarilmaydi — javobi o‘sha animening o‘zi.
- **Generator sifati:** javobi o‘zidan ko‘rinib turadigan (to‘g‘ri variant shu franshizadan yoki qahramon anime bilan nomdosh) va ikki to‘g‘ri javobli (noto‘g‘ri variant shu qahramonning boshqa faslidan) savollar yaratilmaydi.
- **Tanlov tartibi:** qo‘lda yozilgan savollar (`dedupeKey` `gen:` bilan boshlanmaydi) generatornikidan oldin; ichida — tanlangan qiyinlikka yaqinlik va shablon takrorlanmasligi. Shu sabab aralash rejimda ham avval syujet savollari chiqadi. Kunlik challenge ham shu savollardan tanlaydi.
- **Raundlar:** 10/15/20 (`ALLOWED_ROUNDS`); kunlik challenge 5 raundligicha qoladi. Har bir anime kamida 10 savolga yetishi uchun savoli yetmaydigan film va OVA’larga bitta qo‘shimcha «keyinroq chiqqan» (yoki «kamroq qismli») savoli yaratiladi.

---

## Ochiq masalalar / keyingi bosqichlar
- **AnimeThemes API 503** — opening ingest hozircha lokal sintetik ffmpeg parchalari bilan (`source: "local-synthetic"`). API tiklangach `npm run ingest:openings -- --force` qayta ishga tushiriladi (haqiqiy opening audio va qo‘shiq/artist ma’lumotlari bilan).
- **Tashqi credentiallar yo‘q:** Google/Discord OAuth, Upstash Redis, Cloudflare R2, OpenAI, Sentry, Plausible/PostHog, Vercel/Neon — lokal fallback va hujjatlashtirilgan konfiguratsiya bilan qoldirilgan.
- **Production deploy** ushbu muhitdan bajarilmadi (Vercel/Neon akkauntlari yo‘q); `vercel.json`, env ro‘yxati va qadamlar `README.md`/`HANDOVER.md` da.
- **Anti-cheat:** shubhali tez javoblar bayroqlanadi, lekin ball nolga tushirilmaydi; kelajakda server-side replay/audit jadvali qo‘shilishi mumkin.
- **Erta chiqish:** tashlab ketilgan sessiyalar `active` holida qoladi; kelajakda `abandoned` tozalash job’i.
