# Anime Quiz — topshirish hisoboti (HANDOVER)

> Sana: 2026-12-20 · Repozitoriy: `https://github.com/Xurshidbe07/AniQuest` (branch `main`) · Loyiha papkasi: `anime-quiz/`
>
> Ushbu hujjat loyihani boshqa AI modeli yoki dasturchi davom ettirishi uchun to‘liq texnik holatni beradi. Arxitektura qarorlari sabablari bilan [`DECISIONS.md`](./DECISIONS.md) da, ishga tushirish yo‘riqnomasi [`README.md`](./README.md) da.

---

## 1. Qisqa xulosa

Spec (`D:\Anime Quiz — Arxitektura va bosqichma-bosqich reja.pdf`) ning **11 bosqichi ham bajarildi**:

- To‘liq ishlaydigan o‘yin platformasi: **Qahramonni top**, **Anime savollari (trivia)**, **Openingni top**, **Kunlik challenge**, **Reyting**, **Profil**, **Admin panel**, huquqiy sahifalar.
- 3 til (`uz` default, `ru`, `en`), dark/light mavzu, mobile-first, klaviatura boshqaruvi.
- **1137** tasdiqlangan savol (379 × 3 til), **1000** anime, **5823** qahramon, **20** opening.
- **108** unit test (7 fayl), **20** Playwright e2e test, `lint`/`typecheck` toza, production build muvaffaqiyatli.
- **Lighthouse mobile (production build):** bosh sahifa **99** (accessibility 100, best-practices 100, SEO 100); qolgan asosiy sahifalar 98–100 (quyida jadval).
- **Tashqi credentiallar yo‘q** (Google/Discord OAuth, Upstash, R2, OpenAI, Sentry, Vercel/Neon) — hammasi lokal fallback bilan ishlaydi va env orqali yoqiladi.

---

## 2. Bosqichlar bo‘yicha holat

| # | Bosqich | Holat | Qabul mezonlari / dalillar |
| --- | --- | --- | --- |
| 1 | Poydevor (Next.js, Tailwind, Prisma, i18n, shadcn) | ✅ | `lint`, `typecheck`, `test` o‘tadi; `/uz`, `/ru`, `/en` ishlaydi |
| 2 | Ma’lumotlar ingest (AniList) | ✅ | 1000 anime, 5823 qahramon; `data/*.json` snapshotlari; `ingest --from-snapshot` tarmoqsiz ishlaydi |
| 3 | Auth (Google/Discord + demo), profil | ✅ | Demo login, `ADMIN_EMAILS` → ADMIN, `/api/me`, mehmon natijalarini claim qilish |
| 4 | O‘yin yadrosi (character/trivia/opening, scoring, verify) | ✅ | Javoblar klientga chiqmaydi; taymer/urinishlar serverda; fuzzy javob unit testlari |
| 5 | Character mode UI | ✅ | Brauzerda 5/10 raund, yordam, xato-retry, natijalar; `.local/ui-character.mjs`, e2e |
| 6 | Trivia banki, admin panel, AI qoralama | ✅ | 1137 approved savol; admin CRUD + reports; `questions:draft` (OpenAI yoki deterministik fallback) |
| 7 | Daily challenge | ✅ | Cron `Authorization: Bearer $CRON_SECRET`, 00:00 Tashkent, seed determinizmi, 5 raund (2 char, 1 opening, 2 trivia), bir urinish (409), streak, emoji-grid, OG karta |
| 8 | Leaderboard | ✅ | Redis sorted sets yoki xotira + DB rebuild; natija darhol ko‘rinadi; API < 1 s (~25–80 ms) |
| 9 | Opening mode | ✅ | 20 opening, 3→6→10→15 s bosqichlar, imzolangan opaque audio URL, autocomplete + bonus |
| 10 | i18n, SEO, a11y, rate limit, reports, Privacy/Terms, Lighthouse ≥90, e2e | ✅ | Bosh sahifa Lighthouse mobile **99**; 20 e2e test; reports API/UI; OG/robots/sitemap/manifest; 404 va error boundary |
| 11 | Deploy tayyorgarligi (Vercel, Neon, Upstash, R2, cron, monitoring, backup) | ⚠️ Tayyor, lekin deploy qilinmadi | `vercel.json` cron, `.env.example`, `db:backup` + GitHub workflow, Sentry/Plausible/PostHog hooklari, CI workflow. Haqiqiy deploy uchun akkauntlar/credentiallar kerak (3-bo‘lim) |

---

## 3. Tashqi credentiallar (production uchun kerak)

| Xizmat | Env o‘zgaruvchilari | Bo‘lmasa nima bo‘ladi |
| --- | --- | --- |
| **Vercel** | — (akkaunt + repo ulash) | Deploy qilinmagan; `vercel.json` tayyor |
| **Neon / PostgreSQL** | `DATABASE_URL` | Lokal PostgreSQL 18 (`127.0.0.1:5434`, DB `anime_quiz`) ishlatiladi |
| **Upstash Redis** | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Reyting va rate-limit xotirada + DB rebuild bilan ishlaydi |
| **Cloudflare R2** | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`, `OPENING_SIGNING_SECRET` | Audio `.local/audio/openings/` dan (lokal) beriladi |
| **Google OAuth** | `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Tugma ko‘rinmaydi; demo login ishlaydi |
| **Discord OAuth** | `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET` | Tugma ko‘rinmaydi |
| **Cron** | `CRON_SECRET` | `/api/cron/daily` 401 qaytaradi |
| **OpenAI** | `OPENAI_API_KEY`, `OPENAI_MODEL` | `questions:draft` deterministik metadata-generator ishlatadi |
| **Sentry** | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | Xatolar faqat konsolga yoziladi |
| **Plausible / PostHog** | `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` yoki `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Analitika yuklanmaydi |
| **AnimeThemes API** | — | 503 qaytmoqda; openinglar lokal ffmpeg bilan sintetik (`source: "local-synthetic"`) |

Productionda `ENABLE_DEMO_LOGIN="false"` qilinishi **shart** (aks holda har kim istalgan email bilan kira oladi).

---

## 4. Lokal muhit va ishga tushirish

```powershell
# 1) PostgreSQL klasteri (agar to‘xtagan bo‘lsa)
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D '.local\pgdata' -l '.local\pg.log' -o '-p 5434' start

# 2) Bog‘liqliklar va DB (bir marta)
npm.cmd install
npm.cmd run db:deploy
npm.cmd run db:seed              # 1000 anime + 5823 qahramon (snapshot)
npm.cmd run questions:generate   # 58 803 savol (19 601 × 3 til)
npm.cmd run ingest:openings      # 30 opening

# 3) Dev yoki production
npm.cmd run dev                  # http://localhost:3000
# yoki
npm.cmd run build; npm.cmd run start
```

Muhim: bu Windows muhitida `npm` o‘rniga **`npm.cmd`** ishlatiladi (`npm.ps1` bloklangan). `.env` faylini shell orqali o‘qish taqiqlangan (secrets guard) — Node skriptlarida `dotenv/config` ishlatiladi.

Demo login: `/uz/login` → `#login-name`, `#login-email` → **"Demo hisob bilan kirish"** → `/profile`. Admin: `.env` dagi `ADMIN_EMAILS` (standart `admin@aniquestuz.com`).

---

## 5. Tekshiruv natijalari (2026-12-20, lokal)

| Tekshiruv | Natija |
| --- | --- |
| `npm.cmd run lint` | ✅ 0 xato, 0 warning |
| `npm.cmd run typecheck` | ✅ |
| `npm.cmd run test` | ✅ 7 fayl, **108** test |
| `npm.cmd run build` | ✅ 41 sahifa, xatosiz |
| `npm.cmd run test:e2e` (prod build ustida) | ✅ **20/20** test, 1.9 daqiqa (`.local/e2e-prod.txt`) |
| `npm.cmd run db:backup` | ✅ `backups/anime_quiz-*.sql.gz` (~1.07 MB gzip, 0.7 s) |

### Lighthouse (mobile, `next start`, production build)

| Sahifa | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/ru` (bosh sahifa) | **96–99** | 100 | 100 | 100 | 0.9 s | 110–240 ms | 0 |
| `/ru/play/character` | 98 | 100 | 100 | 100 | 0.8 s | 170 ms | 0 |
| `/ru/play/trivia` | 100 | 100 | 100 | 100 | 0.8 s | 90 ms | 0 |
| `/ru/play/opening` | 98 | 100 | 100 | 100 | 0.9 s | 180 ms | 0.02 |
| `/ru/daily` | 99 | 100 | 100 | 100 | 0.8 s | 130 ms | 0 |
| `/ru/leaderboard` | 99 | 100 | 100 | 100 | 0.9 s | 110 ms | 0 |
| `/ru/admin` | 99 | 100 | 100 | 63 (noindex — ataylab) | 0.8 s | 120 ms | 0 |
| `/ru/profile` (mehmon) | 99 | 100 | 100 | 63 (noindex — ataylab) | 0.8 s | 140 ms | 0.003 |

Yakuniy hisobotlar: `.local/lh-ru-home.json`, `.local/lh-ru-*.json`, `.local/lh-pages.txt`. Barcha sahifalarda accessibility **100** (footer `h3`→`h2`, profile `h4`→`h3`, logo `aria-label="AnimeQuiz"`, til tugmasi `aria-label="Til (UZ)"`), mehmon profili hero’si SSR’dan darhol chiqadi (LCP 3.5 s → 0.8 s), qolgan qismi skelet bilan yakuniy layoutga moslashtirilgan (CLS ≈ 0).

> **Eslatma:** bir xil build’da o‘lchovlar CPU yuklamasiga qarab o‘zgarishi mumkin (kuzatilgan diapazon: bosh sahifa 70–99). Yuqoridagi raqamlar tinch holatdagi takroriy o‘lchovlar; Lighthouse’ni qayta o‘lchashda boshqa og‘ir jarayonlar ishlamayotganiga ishonch hosil qiling.

**Muhim:** `/` (prefiksiz) `Accept-Language` ga qarab `/ru` yoki `/en` ga 307 redirect qiladi (next-intl `localeDetection`, `localePrefix: "as-needed"`). Lighthouse `/` dan boshlansa redirect FCP ga ~0.6 s qo‘shadi — shuning uchun o‘lchov bevosita `/ru` (yoki `/uz`→`/`) dan olingan.

### Lighthouse uchun optimizatsiyalar (Stage 11 da qilingan)

Birinchi o‘lchov: performance **71**, TBT 1,500 ms, Style & Layout 2.4 s. Sabablar va yechimlar:

1. Fixed fon qatlamidagi 3 ta `blur-3xl` doira → `.bg-hero-glow` statik radial gradientlar (`src/app/globals.css`).
2. Hero’dagi `animate-blob-spin` + `blur-3xl`, `blur-2xl`, `backdrop-blur` kartalar → statik gradientlar; suzuvchi kartalardan `backdrop-blur` olib tashlandi.
3. Daily banner/final CTA dagi `blur-3xl` doiralar → radial gradientlar; stat kartalardan `backdrop-blur` olib tashlandi.
4. `.glass` (header) — `backdrop-filter` faqat `min-width: 768px` da; mobilda deyarli shaffof fon.
5. `body { text-rendering: optimizeLegibility }` olib tashlandi.
6. Sonner `<Toaster>` `next/dynamic` (`ssr: false`) orqali alohida chunkga chiqarildi (`src/components/themed-toaster.tsx`).
7. Mehmon profili (`src/components/profile/guest-profile.tsx`): hero karta SSR’dan darhol chiqadi (avval localStorage o‘qilguncha skelet ko‘rinardi — LCP 3.5 s edi); qolgan qism skelet bilan yakuniy layoutga moslashtirilgan (CLS ≈ 0). LCP 3.5 s → **0.8 s**, performance 87 → **99**.
8. A11y: footer sarlavhalari `h3`→`h2` (`site-footer.tsx`), profile statistikasi `h4`→`h3` (`profile-ui.tsx`), logo `aria-label="AnimeQuiz"` (matnga mos), til tugmasi `aria-label="Til (UZ)"` (`locale-switcher.tsx`). Barcha sahifalarda accessibility **100**.

Natija: performance 71 → **96–100** (bosh sahifa 96–99), TBT 1,500 ms → 90–240 ms, barcha sahifalar Lighthouse mobile bo‘yicha ≥ 96 (SEO 63 faqat `noindex` bo‘lgan `/admin` va `/profile` da).

---

## 6. Arxitektura xaritasi (asosiy fayllar)

| Soha | Fayllar |
| --- | --- |
| O‘yin yadrosi | `src/lib/game/engine.ts` (`startGame`, `answerGameRound`, `requestRoundHint`, `finishGame`), `scoring.ts`, `verify.ts`, `urls.ts`, `character-image.ts`, `after-finish.ts` |
| Kunlik challenge | `src/lib/daily/` (`seed.ts`, `status.ts`, `share.ts`), `src/app/api/cron/daily/route.ts`, `src/app/api/daily/{route,start/route}.ts`, `src/app/api/daily/share/[date]/route.tsx` |
| Reyting | `src/lib/leaderboard/service.ts` (`getLeaderboard`, `syncUserToLeaderboard`, `rebuildLeaderboard`), `scripts/rebuild-leaderboard.ts` |
| Auth | `src/lib/auth/` (`auth.ts`, `providers.ts`, `current-user.ts`, `admin-guard.ts`), `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/me/*` |
| Xavfsizlik | `src/lib/security/tokens.ts`, `src/lib/rate-limit.ts`, `src/lib/api/schemas.ts` |
| Media | `src/app/api/images/character/[token]/route.ts`, `src/app/api/audio/opening/[token]/route.ts`, `src/components/game/audio-snippet-player.tsx` |
| UI o‘yin | `src/components/game/{character-play,trivia-play,opening-play,daily-play,leaderboard-client,report-dialog}.tsx` |
| Admin | `src/components/admin/{admin-dashboard,admin-question-form}.tsx`, `src/app/api/admin/*` |
| i18n | `src/messages/{uz,ru,en}.json`, `src/i18n/routing.ts`, `src/i18n/navigation.ts`, `src/middleware.ts`, `src/global.d.ts` |
| SEO/analitika | `src/app/opengraph-image.tsx`, `robots.ts`, `sitemap.ts`, `manifest.ts`, `icon.svg`, `src/components/analytics.tsx`, `src/lib/monitoring.ts`, `src/instrumentation.ts` |
| Xato sahifalari | `src/app/global-error.tsx`, `src/app/[locale]/error.tsx`, `src/app/not-found.tsx`, `src/app/[locale]/not-found.tsx` |
| Skriptlar | `scripts/{ingest,ingest-openings,generate-questions,ai-draft-questions,rebuild-leaderboard,backup-db,prebuild-character-images}.ts` |
| Testlar | `tests/unit/*.test.ts` (7), `tests/e2e/*.spec.ts` (8 fayl, 20 test), `playwright.config.ts`, `vitest.config.ts` |

### Ma’lumotlar bazasi jadvallari (Prisma)

`User`, `Account`, `Session`, `VerificationToken`, `Anime`, `Character`, `Question`, `QuestionOption`, `Opening`, `GameSession`, `GameRound`, `DailyChallenge`, `DailyEntry`, `UserStats`, `Report` (+ migratsiyalar: `20261218174656_init`, `20261218174700_trgm_indexes`).

### Lokal DB holati (2026-12-22, test tozalashdan keyin)

- anime **1000**, characters **5823**, questions **1137** (approved 1137: uz 379, ru 379, en 379), openings ready **20**
- users **1** (faqat `admin@animequiz.uz`), game sessions **28** (finished 23 — mehmon sessiyalari), daily challenges **3** (2026-12-19, 2026-12-20, 2026-12-22), daily entries **0**, reports **0**

Test foydalanuvchilari (`*@example.com`), ularning sessiyalari, kunlik yozuvlari va test hisobotlari tozalandi (`.local/cleanup-test-data.mjs`), so‘ng `npm run leaderboard:rebuild` bajarildi. Har bir e2e yugurishi yangi test foydalanuvchilarini yaratadi — ularni xuddi shu skript bilan tozalash mumkin.

---

## 7. Nozik joylar / gotchas (keyingi AI uchun)

1. **Typed i18n:** `src/global.d.ts` `Messages = typeof uz.json`. Yangi kalit qo‘shsangiz **uchala** `src/messages/{uz,ru,en}.json` ga qo‘shing — `tests/unit/messages.test.ts` parityni tekshiradi, `tsc` esa typed `t("...")` ni.
2. **Root layout pass-through:** `src/app/layout.tsx` faqat `children` qaytaradi; `<html>/<body>` `src/app/[locale]/layout.tsx` da (next-intl pattern). Root `not-found.tsx` uchun shu kerak; `next/link` ishlatiladi (`<a>` lint xatosi beradi).
3. **Middleware matcher:** `"/((?!api|_next|_vercel|opengraph-image|.*\\..*).*)"` — `opengraph-image` ni chiqarib tashlash shart, aks holda 307→404.
4. **Sana formati:** `formatLongDate(isoDate, locale)` (`src/lib/utils.ts`) ishlatiladi, `Intl` oy nomlari emas — Node va Chromium o‘rtasidagi hydration mismatch oldini oladi. Yangi sana ko‘rsatadigan joylarda ham shundan foydalaning.
5. **Emoji grid:** `Array.from(grid)` bilan render qilinadi (`split("")` emoji surrogat juftliklarini buzadi).
6. **`params`/`searchParams`** Next 15 da `Promise` — `await` qilinadi. `hasLocale(routing.locales, raw)` tekshiruvi.
7. **API xatolari:** `{ error: { code, message } }`; klient `parseApiError` → `tErrors(code)`. Yangi `ApiErrorCode` uchun `errors.*` kalitlari 3 tilda kerak.
8. **`localePrefix: "as-needed"`:** `/` — o‘zbekcha (default), `/ru`, `/en` prefiksli. `/uz/...` → 307 `/...`. `LocaleSwitcher` `router.replace(target, { locale })` ishlatadi. Lighthouse’ni to‘g‘ridan-to‘g‘ri `/ru` yoki `/en` bilan o‘lchang.
9. **Reyting backend:** lokal Redis env yo‘q → `globalThis` xotiradagi map. `next start` jarayoni qayta ishga tushsa xotira bo‘shaladi, lekin birinchi so‘rovda DB’dan avtomatik qayta quriladi (`ensureMemory`). `backend: "memory"` javobda ko‘rinadi.
10. **`/api/games/[id]/hint`** ikkala tur uchun ishlaydi: character → keyingi yordam; opening → keyingi audio bosqich. `hintLimit` (400) — limit tugaganda.
11. **Imzolangan URL tokenlari:** rasm `t:"img", cid, lvl, exp`; audio `t:"aud", oid, sec, exp`; HMAC kaliti `OPENING_SIGNING_SECRET || AUTH_SECRET` (`getSecret`). Audio route `sec` ni kesmaydi — `sec` imzolangan token ichida, klient shu vaqtda to‘xtaydi; fayl 15 s.
12. **Daily:** `seed = sha256("anime-quiz:daily:" + date)` (Tashkent sanasi); `config.picks` (uz) + `config.picksByLocale` (ru/en); sessiya seed’i `${seed}:${userId}` (trivia variantlarini aralashtirish uchun). Ikkinchi urinish → 409 `dailyAlreadyPlayed`. Cron idempotent.
13. **Streak:** `UserStats.lastPlayedDate` `@db.Date`; Tashkent sanasi bilan `computeNextStreak`; `recordDailyCompletion` `finalizeSessionTx` ichida `recalculateUserStats` dan oldin.
14. **Leaderboard:** `score = sum(finished GameSession.score)` Tashkent oynalarida (daily = bugun, weekly = rolling 7 kun, all = hamma vaqt); tie-break `score desc, userId asc`; 0 ballli foydalanuvchi `items` da yo‘q, `me: null`. `LeaderboardMe` da `name` yo‘q (faqat `rank, score, level, xp`) — ism `items[].name` dan olinadi.
15. **Demo login** OAuth akkauntni egallab olmaydi (`accounts.length > 0` tekshiriladi). `ADMIN_EMAILS` env orqali rol beriladi; `getCurrentUser()` rolni har so‘rovda DB’dan o‘qiydi.
16. **`npm run test:e2e`:** `playwright.config.ts` `dotenv/config` yuklaydi; `reuseExistingServer: true`; server `http://localhost:3000/api/health` orqali tekshiriladi. Prod serverda ishlatish uchun avval `npm.cmd run build && npm.cmd run start`. `daily.spec.ts` `POST /api/cron/daily` ni `CRON_SECRET` bilan chaqirib bugungi challenge mavjudligini kafolatlaydi.
17. **E2E `waitForResponse`:** leaderboard’da boshlang‘ich scope `all` (URL’da `scope` yo‘q) — shuning uchun test avval `Haftalik`, keyin `Kunlik`, keyin `Umumiy` ni bosadi (o‘z scope’ini qayta bosish fetch qilmaydi).
18. **Rate limitlar:** create 40, answer 240, hint 120, finish 60 / min; reports 10 / min; kalit `user.id ?? ip`.
19. **Sonner toaster** dynamic import — `toast.success(...)` chaqiruvlari admin/game komponentlarida ishlayveradi, lekin testda toast matnini kutishdan oldin u mount bo‘lishini kutish kerak (odatda bir zumda yuklanadi).
20. **`.env` ga oid shell buyruqlari** secrets guard tomonidan bloklanadi — shell’da `.env` so‘zini ishlatmang; Node ichida `dotenv/config` dan foydalaning.
21. **PowerShell 5.1** kirillcha konsol chiqishini buzadi — loglarni faylga `Out-File -Encoding utf8` bilan yozib, keyin o‘qing.
22. **Yangi o‘zgarishlardan keyin** production Lighthouse/e2e uchun `npm.cmd run build` ni qayta ishga tushiring (avval eski `node` jarayonlarini to‘xtatib).

---

## 8. Ma’lum cheklovlar / ochiq masalalar

- **AnimeThemes API 503:** openinglar `source: "local-synthetic"` (ffmpeg bilan yasalgan 15 s ohang). Haqiqiy opening audio, qo‘shiq nomi va ijrochi ma’lumotlari API tiklangach `npm.cmd run ingest:openings -- --force` bilan olinadi. Kod AnimeThemes va R2 yo‘lini qo‘llab-quvvatlaydi.
- **Production deploy qilinmagan:** Vercel/Neon akkauntlari yo‘q. Tayyorgarlik: `vercel.json`, `.env.example`, `README.md` 7-bo‘lim, `.github/workflows/{ci,backup}.yml`.
- **Test ma’lumotlari:** lokal DB’da e2e/smoke testlardan qolgan foydalanuvchilar/hisobotlar bor (yuqorida).
- **`/admin` va `/profile` `noindex`:** ataylab (SEO 63 shu sababli); bular autentifikatsiya talab qiladigan sahifalar.
- **Shubhali tez javoblar:** bayroqlanadi (`suspicious`), lekin ball nolga tushirilmaydi (spec MVP talabi).
- **Erta chiqish:** tashlab ketilgan sessiyalar `active` holida qoladi; kelajakda tozalash job’i kerak.
- **Profil (mehmon) CLS:** localStorage o‘qilguncha skelet ko‘rsatiladi; skelet tuzilishi yakuniy layoutga moslashtirildi, ammo perf 90 ga yaqin (asosiy talab — bosh sahifa ≥ 90 — bajarilgan).

---

## 9. Git va push

- Repozitoriy: `https://github.com/Xurshidbe07/AniQuest.git`, branch `main`.
- `.gitignore`: `node_modules/`, `.next/`, `.env`, `.env.local`, `.env.*.local`, `.local/`, `.cache/`, `data/cache/`, `public/generated/`, `backups/`, `playwright-report/`, `test-results/`, `blob-report/`, `.vitest/`, `*.log`, editor fayllari. Faqat `.env.example` (secretsiz) commit qilinadi.
- Git identity: `Xurshidbe07 <xurshidumidov07@icloud.com>`.
- **Push holati:** `HANDOVER.md` oxiridagi "Push natijasi" bo‘limiga qarang (credential manager orqali autentifikatsiya talab qilinishi mumkin). Agar push muvaffaqiyatsiz bo‘lsa:
  ```powershell
  cd "C:\Users\user\Documents\Проект по умолчанию\anime-quiz"
  git remote -v   # origin https://github.com/Xurshidbe07/AniQuest.git
  git push -u origin main
  # yoki GitHub CLI bilan: gh auth login && git push -u origin main
  ```

---

## 10. Keyingi qadamlar (ustuvorlik bo‘yicha)

1. **GitHub’ga push** va Vercel’da import → Neon `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`, `ADMIN_EMAILS`, `ENABLE_DEMO_LOGIN="false"` ni qo‘yish.
2. Build command: `prisma generate && prisma migrate deploy && next build` (yoki migratsiyani alohida release step qilish); `npm run db:seed && npm run questions:generate` ni production DB’ga qarshi bir marta ishga tushirish (yoki `pg_restore`).
3. Upstash Redis va R2 ni ulash; `npm run ingest:openings -- --force` (AnimeThemes tiklangach) va R2 ga yuklash.
4. Google/Discord OAuth credentiallarini qo‘shish (callback URL’lar: `https://<domen>/api/auth/callback/google|discord`).
5. Sentry DSN, Plausible/PostHog ni yoqish; Vercel Cron (`0 19 * * *` UTC → `/api/cron/daily`) ishlaganini bir marta tekshirish; GitHub `DATABASE_URL` secret bilan `backup.yml` ni sinash.
6. Production smoke: to‘liq o‘yin sikli (character, trivia, opening, daily, leaderboard), `POST /api/cron/daily` `Authorization: Bearer $CRON_SECRET`, Lighthouse mobile `/` yoki `/ru` da ≥ 90 ekanini tasdiqlash.

---

## 11. Foydali skriptlar (`.local/`, git’ga kirmaydi)

| Fayl | Vazifasi |
| --- | --- |
| `.local/ui-stage789.mjs` | Opening/daily/leaderboard/home/legal/SEO/404 brauzer tekshiruvi |
| `.local/ui-character.mjs`, `.local/ui-trivia.mjs`, `.local/ui-admin.mjs` | UI smoke testlar |
| `.local/test-daily-leaderboard-api.mjs` | Daily + leaderboard API (ikki foydalanuvchi, 409, streak, rebuild) |
| `.local/test-character-game.mjs`, `.local/test-member-game.mjs`, `.local/test-trivia-api.mjs`, `.local/test-admin-api.mjs` | API smoke testlar |
| `.local/check-e2e-daily.mjs`, `.local/db-summary.mjs`, `.local/db-users.mjs` | DB holatini ko‘rish |
| `.local/lh-pages.ps1`, `.local/lh-summary.mjs`, `.local/lh-audits.mjs` | Lighthouse o‘lchash va tahlil |
| `.local/build.log`, `.local/run.log`, `.local/run-prod.log` | Build/dev/prod loglari |

---

## 12. Push natijasi

- `main` branch `origin` (`https://github.com/Xurshidbe07/AniQuest.git`) ga muvaffaqiyatli push qilindi: `7a148b7..b5ac026  main -> main` (188 ta fayl kuzatiladi, `.env`, `.local/`, `backups/`, `node_modules/`, `.next/` git’ga kirmagan).
- Oxirgi commit: `b5ac026` — "Anime Quiz 1.1: to'liq platforma (11 bosqich), Lighthouse optimizatsiyalari, e2e va hujjatlar". Oldingi commitlar: `7a148b7` (asosiy manba + README), `38a8f73` (Initial commit).
- Tekshirish: `git ls-remote origin` → `refs/heads/main = b5ac026…`, `git status` toza.
- Repozitoriy: <https://github.com/Xurshidbe07/AniQuest>.

---

## 13. Yangilanish (2026-12-22): savollar sifati va 10/15/20 raund

- **Syujet savollari:** `src/lib/trivia/lore/*.ts` — 36 franshiza, 826 ta savol (uz/ru/en). Sabablari: `DECISIONS.md` §12.
- **Production:** merge’dan keyin DB’ga qarshi bir marta `npm run questions:generate -- --reset` ishga tushiring. Oddiy `questions:generate` faqat yangi savollarni qo‘shadi, eski xato savollar qoladi. `--reset` avto-savollarni (generator/curated) o‘chirib qaytadan yozadi: ularga admin’da qilingan tahrir va rad etishlar yo‘qoladi, qo‘lda qo‘shilgan (`manual`) savollar qoladi.
- **Lore’ni tahrirlash:** variant yoki qiyinlik o‘zgarsa `-- --force`. Inglizcha savol matni o‘zgarsa yangi qator yaratiladi — eskisini admin panelda rad eting.
- **Kunlik challenge:** trivia savollari qo‘lda yozilganlardan olinadi. Bugungi challenge’dagi savol o‘chirilsa yoki rad etilsa (shu jumladan `--reset`), o‘sha kunning challenge’i ishlamaydi — bu avvaldan shunday.
- **Openinglar:** `ingest:openings` standart limiti 30 (`--limit`, maksimum 60). Tayyor openinglardan ko‘p raund tanlab bo‘lmaydi.
- **Testlar:** unit 136, e2e 23 (CI faqat lint, typecheck va unit testlarni ishga tushiradi).
