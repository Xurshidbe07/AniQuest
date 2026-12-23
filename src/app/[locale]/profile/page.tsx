import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  CalendarCheck,
  Flame,
  Gamepad2,
  Shield,
  Sparkles,
  Target,
  Trophy,
  UserRound,
} from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link, getPathname } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getProfileData } from "@/lib/game/profile";
import { levelProgressPercent, xpToNextLevel } from "@/lib/game/stats";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { GuestClaim } from "@/components/profile/guest-claim";
import { GuestProfile } from "@/components/profile/guest-profile";
import { NameEditor } from "@/components/profile/name-editor";
import {
  AchievementGrid,
  RecentGamesList,
  type AchievementView,
  type GameSummary,
} from "@/components/profile/profile-ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("title"), description: t("subtitle") };
}

function formatDate(value: Date | string, locale: string, withYear = false) {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      ...(withYear ? { year: "numeric" } : {}),
    }).format(new Date(value));
  } catch {
    return String(value).slice(0, 10);
  }
}

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const current = await getCurrentUser();
  if (!current) {
    return <GuestProfile />;
  }

  const profile = await getProfileData(current.id);
  if (!profile) {
    redirect(getPathname({ href: "/login", locale }));
  }

  const t = await getTranslations("profile");
  const common = await getTranslations("common");

  const { stats, user } = profile;
  const xpToNext = xpToNextLevel(stats.xp);
  const achievements: AchievementView[] = profile.achievements;
  const recentGames: GameSummary[] = profile.recentGames.map((game) => ({
    id: game.id,
    mode: game.mode,
    difficulty: game.difficulty,
    score: game.score,
    correctCount: game.correctCount,
    totalRounds: game.totalRounds,
    xpEarned: game.xpEarned,
    finishedAt: (game.finishedAt ?? new Date()).toISOString(),
  }));

  const statCards = [
    { label: t("gamesPlayed"), value: stats.totalGames, icon: Gamepad2, color: "text-brand-crimson" },
    { label: t("correctAnswers"), value: stats.correctAnswers, icon: Target, color: "text-emerald-500" },
    { label: t("accuracy"), value: `${stats.accuracy}%`, icon: Sparkles, color: "text-brand-teal" },
    { label: t("highScoreLabel"), value: stats.highScore, icon: Trophy, color: "text-brand-amber" },
  ];

  const displayName = user.name || user.email?.split("@")[0] || common("guest");
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <GuestClaim />

      <Card className="card-glow overflow-hidden">
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar className="size-20 rounded-2xl shadow-lg">
              {user.image ? <AvatarImage src={user.image} alt={displayName} /> : null}
              <AvatarFallback className="rounded-2xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-2xl font-bold text-white">
                {initials || "AQ"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-2xl font-bold tracking-tight sm:text-3xl">
                  {displayName}
                </h1>
                {user.isAdmin ? (
                  <Badge variant="brand" className="gap-1">
                    <Shield className="size-3" /> {t("admin")}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("memberSince", { date: formatDate(user.createdAt, locale, true) })}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <NameEditor initialName={displayName} />
            {user.isAdmin ? (
              <Button asChild variant="secondary" size="sm">
                <Link href="/admin">
                  <Shield className="size-3.5" /> {t("admin")}
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="gradient" size="sm">
              <Link href="/play/character">
                {t("playNow")} <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_2fr]">
        <Card className="relative overflow-hidden bg-gradient-to-br from-brand-teal/10 via-card to-brand-crimson/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("level")}</p>
                <p className="font-display mt-1 text-5xl font-bold">{stats.level}</p>
              </div>
              <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-amber to-amber-600 text-white shadow-lg">
                <Trophy className="size-7" />
              </span>
            </div>
            <Progress
              value={levelProgressPercent(stats.xp)}
              className="mt-6 h-2.5"
              indicatorClassName="bg-gradient-to-r from-brand-crimson-deep to-brand-teal-deep"
              aria-label={t("xp")}
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {stats.xp} {t("xp")}
              </span>
              <span>{xpToNext === 0 ? t("maxLevel") : t("xpToNext", { xp: xpToNext })}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
                <Flame className="size-5 shrink-0 text-brand-amber" />
                <div>
                  <p className="text-[11px] text-muted-foreground">{t("currentStreak")}</p>
                  <p className="text-sm font-bold">{t("days", { count: stats.currentStreak })}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
                <CalendarCheck className="size-5 shrink-0 text-brand-teal" />
                <div>
                  <p className="text-[11px] text-muted-foreground">{t("bestStreak")}</p>
                  <p className="text-sm font-bold">{t("days", { count: stats.bestStreak })}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          {statCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="bg-card/80">
                <CardContent className="flex items-center gap-3 p-4 sm:p-5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-muted">
                    <Icon className={`size-5 ${item.color}`} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs leading-tight text-muted-foreground">{item.label}</p>
                    <p className="font-display text-2xl font-bold tabular-nums">{item.value}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          <Card className="col-span-2 bg-card/80">
            <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm sm:p-5">
              <span className="flex items-center gap-2">
                <UserRound className="size-4 text-brand-crimson" />
                {t("modes.character")}: <strong>{stats.characterCorrect}</strong>
              </span>
              <span className="flex items-center gap-2">
                <Sparkles className="size-4 text-brand-teal" />
                {t("modes.trivia")}: <strong>{stats.triviaCorrect}</strong>
              </span>
              <span className="flex items-center gap-2">
                <Trophy className="size-4 text-brand-teal" />
                {t("modes.opening")}: <strong>{stats.openingCorrect}</strong>
              </span>
            </CardContent>
          </Card>
        </div>
      </div>

      <section>
        <div className="mb-4">
          <h2 className="font-display text-2xl font-bold">{t("achievementsTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("achievementsSubtitle")}</p>
        </div>
        <AchievementGrid
          achievements={achievements}
          labels={(key) => ({
            title: t(`achievements.${key}.title`),
            description: t(`achievements.${key}.description`),
          })}
          unlockedLabel={t("unlocked")}
          lockedLabel={t("locked")}
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">{t("recentGames")}</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/play/trivia">
              {t("playNow")} <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
        <RecentGamesList
          games={recentGames}
          labels={{ empty: t("noGames") }}
          modeLabel={(mode) => t(`modes.${mode as "character" | "trivia" | "opening" | "daily"}`)}
          formatDate={(iso) => formatDate(iso, locale)}
          formatScore={(score) => t("gameScore", { score })}
          formatCorrect={(correct, total) => t("gameCorrect", { correct, total })}
        />
      </section>
    </div>
  );
}
