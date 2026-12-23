"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Gamepad2, LogIn, Sparkles, Target, Trophy, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  getGuestAchievements,
  getGuestResults,
  getGuestStats,
  type GuestStats,
} from "@/lib/client/guest-storage";
import { levelProgressPercent, xpToNextLevel, type AchievementProgress } from "@/lib/game/stats";
import { AchievementGrid, RecentGamesList, type GameSummary } from "./profile-ui";

type GuestState = {
  stats: GuestStats;
  achievements: AchievementProgress[];
  games: GameSummary[];
};

export function GuestProfile() {
  const t = useTranslations("profile");
  const [state, setState] = React.useState<GuestState | null>(null);
  const locale = useLocale();

  React.useEffect(() => {
    setState({
      stats: getGuestStats(),
      achievements: getGuestAchievements(),
      games: getGuestResults().map((result) => ({
        id: result.sessionId,
        mode: result.mode,
        difficulty: result.difficulty,
        score: result.score,
        correctCount: result.correctCount,
        totalRounds: result.totalRounds,
        xpEarned: result.xpEarned,
        finishedAt: result.finishedAt,
      })),
    });
  }, []);

  function formatDate(iso: string) {
    try {
      return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  }

  // Hero karta localStorage'ga bog‘liq emas — SSR dan darhol chiqadi (LCP tez bo‘lishi uchun).
  const hero = (
    <Card className="overflow-hidden border-brand-teal/25 bg-gradient-to-br from-brand-teal/10 via-card to-brand-crimson/10">
      <CardContent className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-lg">
            <UserRound className="size-8" />
          </span>
          <div>
            <Badge variant="brand" className="mb-2">
              {t("guestTitle")}
            </Badge>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
            <p className="pretty mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {t("guestDescription")}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
          <Button asChild variant="gradient" size="lg">
            <Link href="/login">
              <LogIn className="size-4" /> {t("loginCta")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/play/character">
              {t("playNow")} <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (!state) {
    // Hero darhol ko‘rinadi; qolgan qism skelet — localStorage o‘qilganda layout siljimaydi (CLS).
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {hero}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_2fr]">
          <Skeleton className="h-44 rounded-3xl" />
          <div className="grid grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-24 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-14 w-64 rounded-xl" />
          <Skeleton className="h-56 rounded-3xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-10 w-56 rounded-xl" />
          <Skeleton className="h-40 rounded-3xl" />
        </div>
      </div>
    );
  }

  const { stats, achievements, games } = state;
  const xpToNext = xpToNextLevel(stats.xp);
  const statCards = [
    { label: t("gamesPlayed"), value: stats.totalGames, icon: Gamepad2, color: "text-brand-crimson" },
    { label: t("correctAnswers"), value: stats.correctAnswers, icon: Target, color: "text-emerald-500" },
    { label: t("accuracy"), value: `${stats.accuracy}%`, icon: Sparkles, color: "text-brand-teal" },
    { label: t("highScoreLabel"), value: stats.bestScore, icon: Trophy, color: "text-brand-amber" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {hero}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_2fr]">
        <Card className="card-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("level")}</p>
                <p className="font-display mt-1 text-4xl font-bold">{stats.level}</p>
              </div>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-lg">
                <Trophy className="size-6" />
              </span>
            </div>
            <Progress
              value={levelProgressPercent(stats.xp)}
              className="mt-5 h-2.5"
              indicatorClassName="bg-gradient-to-r from-brand-crimson-deep to-brand-teal-deep"
              aria-label={t("xp")}
            />
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {stats.xp} {t("xp")}
              </span>
              <span>{t("xpToNext", { xp: xpToNext })}</span>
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
            <Link href="/play/character">
              {t("playNow")} <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
        <RecentGamesList
          games={games}
          labels={{ empty: t("noGames") }}
          modeLabel={(mode) => t(`modes.${mode as "character" | "trivia" | "opening" | "daily"}`)}
          formatDate={formatDate}
          formatScore={(score) => t("gameScore", { score })}
          formatCorrect={(correct, total) => t("gameCorrect", { correct, total })}
        />
      </section>
    </div>
  );
}
