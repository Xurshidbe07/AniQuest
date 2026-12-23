# AniQuest (aniquestuz.com)

O‘zbekiston uchun anime viktorina platformasi: **qahramonni top**, **anime savollari (trivia)**, **openingni top** va har kuni bir marta o‘ynaladigan **kunlik challenge**, reyting, profil, admin panel va uch tilda (`uz` / `ru` / `en`) interfeys.

- **Stack:** Next.js 15 (App Router) · React 19 · strict TypeScript · Tailwind CSS v4 + Radix/shadcn uslubidagi UI · PostgreSQL + Prisma 6 · Auth.js v5 · Upstash Redis (fallback: xotira/DB) · Cloudflare R2 yoki lokal audio · `next-intl` · Vitest · Playwright.
- **Asosiy tamoyil:** to‘g‘ri javoblar, taymer va ball hisobi **faqat serverda**; klientga javoblar hech qachon muddatidan oldin yuborilmaydi.

---

## Imkoniyatlar

| Bo‘lim | Tavsif |
| --- | --- |
| 🕵️ Qahramonni top | Xira/yaqinlashtirilgan rasmdan qahramon ismini topish. 3 urinish, 3 yordam (janr → yil → birinchi harf), 30 s. Har xato/yordam rasmni oydinlashtiradi. |
| 🧠 Anime savollari | 58 803 ta tasdiqlangan savol (19 601 tadan uch tilda; 1000 animening har birida kamida 10 ta): 36 mashhur franshiza bo‘yicha 826 ta qo‘lda yozilgan syujet savoli, musiqa savollari va AniList ma’lumotlaridan yaratilgan 18 xil savol turi. 4 variant, 20 s, klaviatura `1-4` / `Enter`. Xohlagan animeni tanlab, faqat shu anime bo‘yicha o‘ynash mumkin (10/15/20 raund, savollar soniga qarab); syujet testlari bir bosishda tanlanadi. |
| 🎵 Openingni top | 15 soniyalik audio parcha bosqichma-bosqich ochiladi: 3 → 6 → 10 → 15 s (ball koeffitsienti 1.0 → 0.5). Javob — anime nomi (autocomplete) + ixtiyoriy qo‘shiq nomi bonusi. |
| 📅 Kunlik challenge | Har kuni 00:00 (Asia/Tashkent) yangi 5 raund: 2 qahramon, 1 opening, 2 trivia (syujet va musiqa savollari ustun). Barcha foydalanuvchilarga bir xil savollar, kuniga bitta urinish, streak, emoji-grid va OG karta bilan ulashish. |
| 🏆 Reyting | Kunlik / haftalik (oxirgi 7 kun) / umumiy. Natija o‘yin tugashi bilan darhol ko‘rinadi (Redis sorted set yoki xotira + DB rebuild). |
| 👤 Profil | XP, daraja, streak, rejimlar bo‘yicha statistika, mehmon natijalarini hisobga biriktirish. |
| 🛠 Admin panel | Savollar CRUD (qoralama → tasdiqlash → rad etish), hisobotlarni ko‘rish/hal qilish. |
| 🌐 i18n | O‘zbekcha (default), ruscha, inglizcha; URL prefiksi kerak bo‘lgandagina (`/` — uz, `/ru`, `/en`). |
| ♿ UX | Mobile-first, dark/light mavzu, klaviatura boshqaruvi, skip-link, `aria-live` feedback, 404/xatolik sahifalari. |

---

## Tez boshlash (lokal)

### Talablar

- Node.js 22+ (npm)
- PostgreSQL 16+ (lokal klaster yoki Docker)
- Ixtiyoriy: `ffmpeg` (opening parchalari uchun `ffmpeg-static` paketi bilan keladi)

### 1. Bog‘liqliklarni o‘rnatish

```bash
npm install
```

### 2. Muhit o‘zgaruvchilari

```bash
cp .env.example .env
```

`.env` ichida hech bo‘lmaganda quyidagilarni to‘ldiring:

- `DATABASE_URL` — PostgreSQL ulanish satri
- `AUTH_SECRET` — kamida 32 belgili tasodifiy satr (`npx auth secret`)
- `CRON_SECRET` — cron endpoint uchun maxfiy kalit
- `ENABLE_DEMO_LOGIN="true"` — faqat lokal/demo uchun (email + ism bilan kirish)
- `ADMIN_EMAILS="admin@aniquestuz.com"` — admin huquqi beriladigan emaillar

> Lokal PostgreSQL klasteri (loyiha papkasidagi `.local/pgdata`, port `5434`) ishlatilsa:
> `& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D '.local\pgdata' -l '.local\pg.log' -o '-p 5434' start`
> va `DATABASE_URL="postgresql://postgres@127.0.0.1:5434/anime_quiz?schema=public"`.

### 3. Ma’lumotlar bazasi va boshlang‘ich ma’lumotlar

```bash
npm run db:deploy        # migratsiyalar (prisma migrate deploy)
npm run db:seed          # 1000 anime + 5823 qahramon (data/*.json snapshotidan, tarmoqsiz)
npm run questions:generate   # 58 803 trivia savoli (19 601 × 3 til) - approved
npm run ingest:openings      # 30 opening (AnimeThemes yoki lokal ffmpeg fallback)
```

### 4. Ishga tushirish

```bash
npm run dev
```

Ochish: <http://localhost:3000> (uz), `/ru`, `/en`. Demo login: `/login` → ism + email.

### Demo admin

`ADMIN_EMAILS` dagi email bilan demo login qiling (masalan `admin@aniquestuz.com`) — header’da **Admin panel** havolasi paydo bo‘ladi: `/admin`.

---

## Muhit o‘zgaruvchilari

To‘liq ro‘yxat va izohlar `.env.example` da. Qisqacha:

| Guruh | Kalitlar | Izoh |
| --- | --- | --- |
| DB | `DATABASE_URL` | PostgreSQL / Neon (`?sslmode=require`) |
| Auth | `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST` | Auth.js v5 |
| OAuth | `AUTH_GOOGLE_ID/SECRET`, `AUTH_DISCORD_ID/SECRET` | Bo‘sh bo‘lsa tugmalar ko‘rinmaydi |
| Demo/Admin | `ENABLE_DEMO_LOGIN`, `ADMIN_EMAILS` | Productionda demo login **o‘chiriladi** |
| Redis | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Bo‘sh bo‘lsa xotira + DB fallback |
| Audio | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`, `OPENING_SIGNING_SECRET` | R2 bo‘sh bo‘lsa lokal/CDN |
| Cron | `CRON_SECRET` | `Authorization: Bearer $CRON_SECRET` |
| AI | `OPENAI_API_KEY`, `OPENAI_MODEL` | Bo‘sh bo‘lsa deterministik draft generatori |
| Public | `NEXT_PUBLIC_APP_URL` | Metadata, sitemap, OG uchun asosiy URL |
| Analitika | `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Bo‘sh bo‘lsa hech narsa yuklanmaydi |
| Monitoring | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | Bo‘sh bo‘lsa faqat konsol log |

---

## Skriptlar

| Buyruq | Vazifasi |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm run start` | Production build / server |
| `npm run lint` | ESLint (`--max-warnings=0`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit testlar (136 ta) |
| `npm run test:e2e` | Playwright e2e (23 ta test) |
| `npm run format` / `format:check` | Prettier |
| `npm run db:generate` | Prisma Client |
| `npm run db:migrate` / `db:deploy` | Migratsiyalar (dev / prod) |
| `npm run db:seed` | Snapshotdan anime + qahramonlar (`ingest --from-snapshot`) |
| `npm run db:reset` | DB ni noldan qayta qurish + snapshotdan seed (faqat dev) |
| `npm run db:studio` | Prisma Studio |
| `npm run db:backup` | `pg_dump | gzip` → `backups/` (oxirgi 14 nusxa) |
| `npm run ingest` | AniList’dan yangi ma’lumot (`--pages`, `--from-snapshot`, `--no-cache`) |
| `npm run ingest:openings` | Openinglar (AnimeThemes + ffmpeg; `--force`) |
| `npm run questions:generate` | Trivia savollarini yaratish (`--force` yangilaydi, lore banki tuzatilganda ham) |
| `npm run questions:draft` | AI yoki deterministik **qoralama** savollar (`--count`, `--locale`, `--dry`) |
| `npm run images:prebuild` | Qahramon rasmlarini oldindan keshlash |
| `npm run leaderboard:rebuild` | Reytingni DB’dan to‘liq qayta qurish |

---

## Loyiha tuzilishi

```
anime-quiz/
├─ prisma/
│  ├─ schema.prisma           # User, Account, Session, Anime, Character, Question(+Option),
│  │                          # Opening, GameSession, GameRound, DailyChallenge, DailyEntry,
│  │                          # UserStats, Report, ...
│  └─ migrations/             # init + pg_trgm indekslari
├─ scripts/                   # ingest, ingest-openings, generate-questions, ai-draft-questions,
│                             # rebuild-leaderboard, backup-db, prebuild-character-images
├─ src/
│  ├─ app/
│  │  ├─ [locale]/            # /, /play/{character,trivia,opening}, /daily, /leaderboard,
│  │  │                       # /profile, /login, /admin, /privacy, /terms, error, not-found
│  │  ├─ api/                 # games, daily, leaderboard, search, me, reports, admin, cron,
│  │  │                       # images/character/[token], audio/opening/[token], health
│  │  ├─ opengraph-image.tsx, icon.svg, robots.ts, sitemap.ts, manifest.ts
│  │  ├─ global-error.tsx, layout.tsx, not-found.tsx
│  │  └─ globals.css
│  ├─ components/             # site-header/footer, theme/locale switcher, ui/*, game/*, admin/*
│  ├─ i18n/                   # routing (uz default, as-needed prefix), navigation
│  ├─ lib/
│  │  ├─ auth/                # auth.ts, providers, current-user, admin-guard
│  │  ├─ game/                # engine, scoring, verify, seed, urls, character-image, after-finish
│  │  ├─ daily/               # seed/picks, status, share
│  │  ├─ leaderboard/         # service (Redis/xotira/DB), types
│  │  ├─ trivia/              # shablonlar, franshizalar, lore (qo‘lda yozilgan syujet savollari)
│  │  ├─ ingest/              # AniList normalizatsiyasi
│  │  ├─ security/tokens.ts   # HMAC imzolangan tokenlar (rasm/audio)
│  │  ├─ api/                 # Zod sxemalar, javob yordamchilari
│  │  ├─ monitoring.ts        # Sentry Envelope (ixtiyoriy)
│  │  ├─ rate-limit.ts        # Upstash yoki in-memory sliding window
│  │  └─ time.ts, utils.ts
│  ├─ messages/{uz,ru,en}.json
│  ├─ middleware.ts           # next-intl
│  └─ instrumentation.ts      # onRequestError → monitoring
├─ tests/
│  ├─ unit/                   # scoring, verify, daily, messages, templates, utils, ingest
│  └─ e2e/                    # home, character, trivia, opening, daily, leaderboard, admin, a11y
├─ data/                      # anime.json, characters.json (snapshotlar)
├─ vercel.json                # cron: 0 19 * * * UTC → /api/cron/daily
├─ .github/workflows/         # ci.yml (lint/typecheck/test), backup.yml (kunlik pg_dump)
├─ DECISIONS.md               # arxitektura qarorlari (0–11 bosqichlar)
└─ HANDOVER.md                # topshirish hisoboti
```

---

## Arxitektura va xavfsizlik (qisqacha)

- **Maxfiy javoblar:** `GameRound.meta` faqat serverda; klient `payload` + imzolangan media URL oladi. Javob tekshiruvi, urinishlar, vaqt (`servedAt`) va ball serverda hisoblanadi.
- **Imzolangan media:** `/api/images/character/<token>` (`t:"img", cid, lvl, exp`) va `/api/audio/opening/<token>` (`t:"aud", oid, sec, exp`). HMAC-SHA256, 2 soat TTL; URL’da qahramon/anime nomi yo‘q. Rasm bosqichlari `sharp` bilan dinamik (blur + zoom + qoraytirish).
- **Fuzzy javob:** NFKD normalizatsiya, diakritiklar, taxalluslar, teskari so‘z tartibi, `pg_trgm` + Levenshtein.
- **Rate limiting:** `/api/games/*` (40/240/120/60 per min), `/api/reports` (10/min); Upstash yoki xotira.
- **Validatsiya:** har bir API endpoint Zod bilan; xatolar `{ error: { code, message } }`, klient `errors.<code>` orqali tarjima qiladi.
- **Trivia tanlovi:** har sessiyada savollar va shablon turlari takrorlanmaydi (`usedQuestionIds` / `usedTemplates` bo‘yicha rotatsiya); anime tanlansa barcha savollar shu animega (franshizada — barcha fasl va filmlariga) tegishli bo‘ladi va raund soni mavjud savollar sonidan oshmaydi. Qo‘lda yozilgan savollar generatornikidan oldin beriladi.
- **Kunlik challenge:** `seed = sha256("anime-quiz:daily:" + date)`; `[character, character, opening, trivia, trivia]`; `DailyEntry @@unique([challengeId, userId])`; streak `UserStats.lastPlayedDate` bo‘yicha (Asia/Tashkent).
- **Reyting:** `finish` commit’idan keyin `onSessionFinished` → `syncUserToLeaderboard`; Redis yo‘qolsa `leaderboard:rebuild` yoki avtomatik `ensureRedis`.
- **i18n:** typed messages (`src/global.d.ts`), uch til kalitlari parity testi.

Batafsil: [`DECISIONS.md`](./DECISIONS.md).

---

## Testlar va sifat

```bash
npm run lint && npm run typecheck && npm run test
npm run test:e2e            # dev yoki prod server ishlab turishi kerak (reuseExistingServer)
```

- **Unit:** 9 fayl, 136 test (scoring, fuzzy verify, daily seed/streak, i18n parity, shablonlar, lore banki, savol tanlovi, ingest, utils).
- **E2E (Playwright, Chromium):** 23 test — bosh sahifa/3 til/mavzu/SEO/404, qahramon (yordam, xato-retry, to‘g‘ri javob, hisobot), trivia (`1`/`Enter` klaviatura, anime bo‘yicha 10 raund, franshiza testi va API), opening (3→6→10→15 s, opaque audio token), daily (login CTA, to‘liq oqim, natija, OG, ulashish, 409, reload, home holati), leaderboard (tablar, API < 1 s, 400, mobil), admin (anonim rad, savol CRUD, hisobot), a11y/mobil overflow.
- **Lighthouse (mobile, production build):** natijalar `HANDOVER.md` da.

E2E muhit sozlamalari (`playwright.config.ts`): `.env` `dotenv/config` orqali yuklanadi; `PLAYWRIGHT_BASE_URL` berilsa tayyor serverga qarshi ishlaydi; `PLAYWRIGHT_WEB_SERVER_COMMAND="npm run start"` bilan prod serverda ishga tushirish mumkin.

---

## Production deploy (Vercel + Neon + Upstash + R2)

1. **Neon** — PostgreSQL loyihasi yarating, `DATABASE_URL` (`?sslmode=require`) ni oling.
2. **Upstash Redis** — `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
3. **Cloudflare R2** — bucket (`R2_BUCKET`), API token (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`), `OPENING_SIGNING_SECRET`.
4. **Vercel** — repozitoriyni ulang, env o‘zgaruvchilarni qo‘ying (`AUTH_URL`/`NEXT_PUBLIC_APP_URL` = production domeni, `AUTH_SECRET`, `CRON_SECRET`, `ADMIN_EMAILS`, `ENABLE_DEMO_LOGIN="false"`, OAuth credentiallar, ixtiyoriy Sentry/Plausible/PostHog).
5. **Build:** `npm run build` (`prisma generate && next build`). Migratsiyalar: `npm run db:deploy` (Vercel build command’ida yoki qo‘lda).
6. **Cron:** `vercel.json` → `/api/cron/daily` har kuni `0 19 * * *` UTC = **00:00 Asia/Tashkent**. Vercel `CRON_SECRET` ni `Authorization: Bearer` header’ida yuboradi. Qo‘lda tekshirish:
   ```bash
   curl -X POST https://<domen>/api/cron/daily -H "Authorization: Bearer $CRON_SECRET"
   ```
7. **Kunlik zaxira nusxa:** GitHub’da `DATABASE_URL` secretini qo‘ying — `.github/workflows/backup.yml` har kuni 19:30 UTC’da `pg_dump | gzip` qilib artifact yuklaydi (30 kun). Lokal: `npm run db:backup`.
8. **Monitoring/analitika:** `SENTRY_DSN` (server xatolari + `onRequestError`), `NEXT_PUBLIC_SENTRY_DSN` (klient error boundary), `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` yoki `NEXT_PUBLIC_POSTHOG_KEY` — o‘rnatilsa avtomatik yoqiladi.
9. **Ma’lumotlarni ko‘chirish:** `npm run db:seed && npm run questions:generate && npm run ingest:openings` (yoki Neon’ga `pg_restore`).

Batafsil qadamlar va tekshiruv natijalari: [`HANDOVER.md`](./HANDOVER.md).

---

## Ma’lumot manbalari va kreditlar

- **Anime va qahramon ma’lumotlari / rasmlar:** [AniList](https://anilist.co) GraphQL API.
- **Openinglar:** [AnimeThemes](https://animethemes.moe) (API vaqtincha 503 bo‘lganda lokal ffmpeg bilan sintetik 15 s parchalar ishlatiladi).
- **Shriftlar:** Inter, Space Grotesk (Google Fonts, `next/font` orqali self-hosted).
- **Ikonkalar:** Lucide.

---

## Litsenziya va huquqiy eslatma

Loyiha ta’lim/demo maqsadida. Anime nomlari, qahramon tasvirlari va musiqalar tegishli huquq egalariga tegishli. Foydalanuvchi hujjatlari: `/[locale]/privacy` va `/[locale]/terms`.
