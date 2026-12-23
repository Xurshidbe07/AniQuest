import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import {
  ArrowRight,
  CalendarCheck,
  Disc3,
  Flame,
  Lightbulb,
  ListChecks,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserRoundSearch,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { getDailyStatus } from "@/lib/daily/status";
import { getLeaderboard } from "@/lib/leaderboard/service";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ModeKey = "character" | "trivia" | "opening" | "daily";

const MODES: Array<{
  key: ModeKey;
  href: string;
  icon: LucideIcon;
  accent: string;
  iconBg: string;
}> = [
  {
    key: "character",
    href: "/play/character",
    icon: UserRoundSearch,
    accent: "from-brand-crimson/18 via-transparent to-transparent",
    iconBg: "from-brand-crimson-deep to-red-700",
  },
  {
    key: "trivia",
    href: "/play/trivia",
    icon: ListChecks,
    accent: "from-brand-teal/18 via-transparent to-transparent",
    iconBg: "from-brand-teal-deep to-teal-700",
  },
  {
    key: "opening",
    href: "/play/opening",
    icon: Disc3,
    accent: "from-brand-teal/16 via-transparent to-transparent",
    iconBg: "from-teal-700 to-brand-teal-deep",
  },
  {
    key: "daily",
    href: "/daily",
    icon: CalendarCheck,
    accent: "from-brand-amber/20 via-transparent to-transparent",
    iconBg: "from-brand-amber to-amber-600",
  },
];

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);
  const [t, nav, common, tDaily, tCharacter, tGame, user] = await Promise.all([
    getTranslations("home"),
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("daily"),
    getTranslations("play.character"),
    getTranslations("play.game"),
    getCurrentUser(),
  ]);

  const [animeCount, characterCount, questionCount, daily, leaderboard] = await Promise.all([
    prisma.anime.count(),
    prisma.character.count(),
    prisma.question.count({ where: { status: "approved", locale } }),
    getDailyStatus(user?.id ?? null, locale),
    getLeaderboard({ scope: "all", limit: 5, userId: user?.id ?? null }),
  ]);
  const numberFormat = new Intl.NumberFormat(locale);
  const topPlayer = leaderboard.items[0] ?? null;

  const stats = [
    { label: t("statAnime"), value: numberFormat.format(animeCount) },
    { label: t("statCharacters"), value: numberFormat.format(characterCount) },
    { label: t("statQuestions"), value: numberFormat.format(questionCount) },
    { label: t("statModes"), value: "4" },
  ];

  const features = [
    { key: "fair", icon: ShieldCheck, color: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400" },
    { key: "speed", icon: Zap, color: "text-brand-crimson bg-brand-crimson/10" },
    { key: "progress", icon: Trophy, color: "text-brand-teal bg-brand-teal/10" },
  ] as const;

  return (
    <div className="relative">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-4 pt-10 pb-10 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20 lg:pb-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="relative z-10">
            <Badge
              variant="brand"
              className="animate-pop-in gap-1.5 border-brand-crimson/30 bg-brand-crimson/10 px-3 py-1 text-xs"
            >
              <Sparkles className="size-3.5" />
              {t("badge")}
            </Badge>

            <h1 className="font-display mt-5 text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
              {t("title").split(" ").slice(0, -1).join(" ")}{" "}
              <span className="text-gradient">{t("title").split(" ").at(-1)}</span>
            </h1>

            <p className="pretty mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t("subtitle")}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild variant="gradient" size="lg" className="group">
                <Link href="/play/character">
                  <UserRoundSearch className="size-5" />
                  {t("ctaPrimary")}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/play/trivia">
                  <ListChecks className="size-5" />
                  {t("ctaSecondary")}
                </Link>
              </Button>
            </div>

            <dl className="mt-10 grid max-w-xl grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col justify-between border-l-2 border-brand-crimson/45 pl-3"
                >
                  <dt className="text-[11px] font-medium leading-tight tracking-wide text-muted-foreground uppercase">
                    {stat.label}
                  </dt>
                  <dd className="font-display mt-1 text-2xl font-bold tabular-nums">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Hero visual — pure CSS "mystery card" (bezak, o‘qiladigan kontent emas) */}
          <div aria-hidden className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div
              aria-hidden
              className="absolute -inset-8 -z-10 rounded-[40%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--brand-teal)_26%,transparent),transparent_78%)]"
            />
            <div className="relative mx-auto aspect-[4/5] w-full max-w-sm pb-8 sm:pb-6">
              <div className="ring-gradient card-glow absolute inset-x-0 top-0 bottom-8 rotate-[-3deg] overflow-hidden rounded-[2rem] bg-card sm:bottom-6">
                <div className="absolute inset-0 bg-halftone opacity-25" />
                <div className="absolute inset-0 bg-gradient-to-br from-brand-crimson/12 via-transparent to-brand-teal/16" />
                <div className="relative flex h-full flex-col p-5">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="gap-1 text-[10px]">
                      <UserRoundSearch className="size-3" /> {nav("character")}
                    </Badge>
                    <Badge variant="muted" className="text-[10px]">
                      1 / 10
                    </Badge>
                  </div>

                  <div className="relative mt-5 flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(60%_55%_at_50%_45%,color-mix(in_oklab,var(--brand-teal-deep)_65%,#0b1117),#0b1117_78%)]">
                    <div className="absolute inset-0 bg-dots opacity-25" />
                    <div className="relative flex size-28 items-center justify-center rounded-full border border-white/20 bg-white/10">
                      <span className="font-display text-6xl font-bold text-white/90">?</span>
                    </div>
                    <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between rounded-xl bg-black/45 px-3 py-2 text-[11px] text-white/85">
                      <span className="flex items-center gap-1.5">
                        <Target className="size-3.5 text-brand-teal" /> {t("heroBlur")}
                      </span>
                      <span className="font-mono">00:24</span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="h-10 truncate rounded-xl border border-border/80 bg-background/60 px-3.5 text-sm leading-10 text-muted-foreground">
                      {tCharacter("guessPlaceholder")}
                    </div>
                    <div className="flex gap-2">
                      <div className="flex h-9 flex-1 items-center justify-center rounded-xl bg-gradient-to-r from-brand-crimson-deep to-brand-teal-deep text-xs font-semibold text-white">
                        {tGame("submit")}
                      </div>
                      <div className="flex h-9 w-20 items-center justify-center rounded-xl bg-secondary">
                        <Lightbulb className="size-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating cards — chetdan kesilmaydigan va tugma ustiga tushmaydigan joylashuv */}
              <div className="animate-float-slow absolute -top-3 right-1 z-10 flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-card px-3 py-2 shadow-xl sm:-top-4 sm:-right-6">
                <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <p className="text-[10px] text-muted-foreground">{common("correct")}</p>
                  <p className="font-display text-sm font-bold text-emerald-500">+145 {common("points")}</p>
                </div>
              </div>

              <div
                className="animate-float-slow absolute right-2 -bottom-2 z-10 flex items-center gap-2 rounded-2xl border border-brand-amber/35 bg-card px-3 py-2 shadow-xl sm:-right-6 sm:-bottom-4"
                style={{ animationDelay: "-3s" }}
              >
                <span className="flex size-8 items-center justify-center rounded-xl bg-brand-amber/15 text-amber-600 dark:text-brand-amber">
                  <Flame className="size-4" />
                </span>
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {user ? t("daily.streak") : nav("daily")}
                  </p>
                  <p className="font-display text-sm font-bold">
                    {user
                      ? tDaily("streakDays", { count: daily.stats.currentStreak })
                      : t("modes.daily.tag")}
                  </p>
                </div>
              </div>

              {topPlayer ? (
                <div
                  className="animate-float-slow absolute top-1/2 -left-5 z-10 hidden items-center gap-2 rounded-2xl border border-brand-amber/30 bg-card px-3 py-2.5 shadow-xl sm:flex lg:-left-10"
                  style={{ animationDelay: "-5s" }}
                >
                  <span className="flex size-8 items-center justify-center rounded-xl bg-brand-amber/15 text-amber-600 dark:text-brand-amber">
                    <Trophy className="size-4" />
                  </span>
                  <div>
                    <p className="text-[10px] text-muted-foreground">{nav("leaderboard")}</p>
                    <p className="font-display max-w-[9rem] truncate text-sm font-bold">
                      {topPlayer.name}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* ── Modes ────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            {t("modesTitle")}
          </h2>
          <p className="pretty mt-3 text-muted-foreground">{t("modesSubtitle")}</p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            return (
              <Link
                key={mode.key}
                href={mode.href}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-crimson/40 hover:shadow-xl hover:shadow-brand-teal/10"
              >
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-70 transition-opacity group-hover:opacity-100",
                    mode.accent,
                  )}
                />
                <div className="relative flex items-start justify-between">
                  <span
                    className={cn(
                      "flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-transform group-hover:scale-110 group-hover:-rotate-3",
                      mode.iconBg,
                    )}
                  >
                    <Icon className="size-6" />
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    {t(`modes.${mode.key}.tag`)}
                  </Badge>
                </div>
                <h3 className="font-display relative mt-5 text-xl font-bold">
                  {t(`modes.${mode.key}.title`)}
                </h3>
                <p className="pretty relative mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {t(`modes.${mode.key}.description`)}
                </p>
                <span className="relative mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-crimson">
                  {t(`modes.${mode.key}.cta`)}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Daily banner ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="ring-gradient relative overflow-hidden rounded-3xl border border-border bg-[radial-gradient(70%_90%_at_100%_0%,color-mix(in_oklab,var(--brand-crimson)_14%,transparent),transparent_70%),radial-gradient(60%_80%_at_0%_100%,color-mix(in_oklab,var(--brand-teal)_15%,transparent),transparent_70%),var(--card)] p-6 sm:p-8 lg:p-10">
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <Badge variant="brand" className="gap-1.5">
                <CalendarCheck className="size-3.5" /> {t("modes.daily.tag")}
              </Badge>
              <h2 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                {t("daily.title")}
              </h2>
              <p className="pretty mt-3 max-w-2xl leading-relaxed text-muted-foreground">
                {!user
                  ? t("daily.guest")
                  : daily.played && daily.share
                    ? t("daily.played", { score: daily.share.score })
                    : t("daily.notPlayed")}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="gradient" size="lg">
                  <Link href="/daily">
                    <Flame className="size-5" />{" "}
                    {daily.played && user ? t("daily.viewResult") : t("daily.cta")}
                  </Link>
                </Button>
                {!user ? (
                  <Button asChild variant="outline" size="lg">
                    <Link href="/login">{nav("login")}</Link>
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {user ? (
                <>
                  <div className="rounded-2xl border border-border bg-background/70 p-4">
                    <Flame className="size-5 text-brand-amber" />
                    <p className="mt-3 text-xs text-muted-foreground">{t("daily.streak")}</p>
                    <p className="font-display text-2xl font-bold">
                      {tDaily("streakDays", { count: daily.stats.currentStreak })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-background/70 p-4">
                    <Trophy className="size-5 text-brand-amber" />
                    <p className="mt-3 text-xs text-muted-foreground">{t("daily.bestStreak")}</p>
                    <p className="font-display text-2xl font-bold">
                      {tDaily("streakDays", { count: daily.stats.bestStreak })}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-border bg-background/70 p-4">
                    <Target className="size-5 text-brand-crimson" />
                    <p className="mt-3 text-xs text-muted-foreground">{t("daily.attemptLabel")}</p>
                    <p className="font-display text-xl font-bold sm:text-2xl">{t("daily.attemptValue")}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-background/70 p-4">
                    <RefreshCw className="size-5 text-brand-teal" />
                    <p className="mt-3 text-xs text-muted-foreground">{t("daily.resetLabel")}</p>
                    <p className="font-display text-xl font-bold sm:text-2xl">00:00</p>
                  </div>
                </>
              )}
              <div className="col-span-2 rounded-2xl border border-border bg-background/70 p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>2 × {tDaily("rounds.character")}</span>
                  <span>1 × {tDaily("rounds.opening")}</span>
                  <span>2 × {tDaily("rounds.trivia")}</span>
                </div>
                <div className="mt-3 flex gap-1.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-2 flex-1 rounded-full",
                        i < 2 ? "bg-brand-crimson" : i === 2 ? "bg-brand-amber" : "bg-brand-teal",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Top players ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-card/80 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {t("topTitle")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("topSubtitle")}</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/leaderboard">
                <Trophy className="size-4" /> {t("topAll")}
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          {leaderboard.items.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
              {t("topEmpty")}
            </p>
          ) : (
            <ol className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {leaderboard.items.map((item) => (
                <li
                  key={item.userId}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-3",
                    item.isMe && "border-brand-crimson/50 bg-brand-crimson/5",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold",
                      item.rank === 1
                        ? "bg-amber-400/20 text-amber-600 dark:text-amber-300"
                        : item.rank === 2
                          ? "bg-slate-300/30 text-slate-600 dark:text-slate-200"
                          : item.rank === 3
                            ? "bg-orange-400/20 text-orange-600 dark:text-orange-300"
                            : "bg-muted text-muted-foreground",
                    )}
                  >
                    {item.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {common("level")} {item.level}
                    </p>
                  </div>
                  <span className="font-display text-sm font-bold tabular-nums">
                    {numberFormat.format(item.score)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {t("featuresTitle")}
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.key} className="bg-card/80 transition hover:-translate-y-0.5 hover:shadow-lg">
                <CardContent className="flex gap-4 pt-6">
                  <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", feature.color)}>
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold">{t(`features.${feature.key}.title`)}</h3>
                    <p className="pretty mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {t(`features.${feature.key}.description`)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-10">
          <h2 className="font-display text-center text-3xl font-bold tracking-tight sm:text-4xl">
            {t("howTitle")}
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {(["one", "two", "three"] as const).map((step, index) => (
              <li key={step} className="relative rounded-2xl border border-border bg-card p-6">
                <span className="font-display absolute -top-4 left-6 flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-sm font-bold text-white shadow-lg">
                  {index + 1}
                </span>
                <h3 className="font-display mt-3 text-lg font-bold">{t(`howSteps.${step}.title`)}</h3>
                <p className="pretty mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`howSteps.${step}.description`)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[radial-gradient(60%_80%_at_0%_0%,color-mix(in_oklab,var(--brand-teal-deep)_92%,#000),transparent_70%),linear-gradient(135deg,var(--brand-teal-deep),var(--brand-crimson-deep)_68%,#991b1b)] px-6 py-12 text-center text-white shadow-2xl shadow-brand-crimson/20 sm:px-12 sm:py-16">
          <div aria-hidden className="absolute inset-0 bg-halftone opacity-20" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              {t("ctaTitle")}
            </h2>
            <p className="mt-3 text-base text-white/85">{t("ctaSubtitle")}</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-white text-slate-900 hover:bg-white/90">
                <Link href="/play/character">
                  <UserRoundSearch className="size-5" /> {t("ctaPrimary")}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link href="/daily">
                  <CalendarCheck className="size-5" /> {t("ctaDaily")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
