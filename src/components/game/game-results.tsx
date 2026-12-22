"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Home,
  ListChecks,
  LogIn,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { GameSummary, RoundKind } from "@/lib/game/types";

const KIND_KEY: Record<RoundKind, "character" | "trivia" | "opening"> = {
  character: "character",
  trivia: "trivia",
  opening: "opening",
};

export function GameResults({
  summary,
  loggedIn,
  onPlayAgain,
}: {
  summary: GameSummary;
  loggedIn: boolean;
  onPlayAgain: () => void;
}) {
  const t = useTranslations("play.results");
  const gameT = useTranslations("play.game");
  const common = useTranslations("common");
  const nav = useTranslations("nav");
  const locale = useLocale();
  const numberFormat = React.useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const accuracy = summary.accuracy;
  const messageKey =
    accuracy >= 100 ? "perfect" : accuracy >= 80 ? "great" : accuracy >= 50 ? "good" : "tryAgain";

  const stats = [
    {
      key: "correct",
      label: t("correct"),
      value: `${summary.correctCount}/${summary.totalRounds}`,
      icon: CheckCircle2,
      color: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    },
    {
      key: "accuracy",
      label: t("accuracy"),
      value: `${accuracy}%`,
      icon: Target,
      color: "bg-brand-pink/15 text-brand-pink",
    },
    {
      key: "xp",
      label: t("xpEarned"),
      value: `+${numberFormat.format(summary.xpEarned)} XP`,
      icon: Zap,
      color: "bg-brand-amber/15 text-orange-600 dark:text-brand-amber",
    },
    {
      key: "level",
      label: t("level"),
      value: String(summary.level),
      icon: Star,
      color: "bg-brand-violet/15 text-brand-violet dark:text-brand-cyan",
    },
  ];

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-6 pb-16 sm:px-6 sm:py-10 lg:px-8">
      {/* Sarlavha kartasi */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-violet via-brand-pink to-rose-500 p-6 text-center text-white shadow-2xl shadow-brand-pink/20 sm:p-10">
        <div aria-hidden className="absolute inset-0 bg-halftone opacity-20" />
        <div aria-hidden className="absolute -top-24 -right-16 size-64 rounded-full bg-white/15 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 -left-16 size-64 rounded-full bg-black/15 blur-3xl" />

        <div className="relative flex flex-col items-center">
          <span className="flex size-16 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-lg backdrop-blur">
            <Trophy className="size-8" />
          </span>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            {t("title")}
          </h2>
          <p className="pretty mt-2 max-w-md text-sm leading-relaxed text-white/85">
            {t("subtitle")}
          </p>

          <div className="mt-6 rounded-2xl border border-white/15 bg-black/20 px-7 py-3.5 backdrop-blur">
            <p className="text-[11px] font-semibold tracking-wider text-white/75 uppercase">
              {t("score")}
            </p>
            <p className="font-display text-5xl leading-tight font-bold tabular-nums sm:text-6xl">
              {numberFormat.format(summary.score)}
            </p>
          </div>

          {summary.leveledUp ? (
            <Badge className="animate-pop-in mt-4 gap-1.5 border-transparent bg-white px-3 py-1 text-xs text-slate-900 shadow-lg">
              <Sparkles className="size-3.5" /> {t("newLevel")} · {t("level")} {summary.level}
            </Badge>
          ) : null}
        </div>
      </div>

      {/* Asosiy ko‘rsatkichlar */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.key} className="gap-2 border-border/80 p-4">
              <span className={cn("flex size-9 items-center justify-center rounded-xl", stat.color)}>
                <Icon className="size-4.5" />
              </span>
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {stat.label}
              </p>
              <p className="font-display text-xl font-bold tabular-nums">{stat.value}</p>
            </Card>
          );
        })}
      </div>

      {/* Natija izohi */}
      <div className="animate-pop-in mt-4 flex items-start gap-3 rounded-2xl border border-brand-pink/20 bg-gradient-to-r from-brand-pink/10 via-brand-violet/10 to-brand-cyan/10 px-4 py-3.5">
        <Sparkles className="mt-0.5 size-5 shrink-0 text-brand-pink" />
        <p className="text-sm leading-relaxed font-medium">{t(messageKey)}</p>
      </div>

      {/* Mehmon / profil eslatmasi */}
      {loggedIn ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>{t("savedToProfile")}</span>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-surface/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm">
            <LogIn className="mt-0.5 size-4 shrink-0 text-brand-violet" />
            <div className="space-y-0.5">
              <p className="font-semibold">{t("loginToSave")}</p>
              <p className="text-xs text-muted-foreground">{t("guestSaved")}</p>
            </div>
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/login">
              <LogIn className="size-4" /> {nav("login")}
            </Link>
          </Button>
        </div>
      )}

      {/* Raundlar bo‘yicha tahlil */}
      <div className="mt-6 rounded-3xl border border-border bg-card p-5 sm:p-6">
        <h3 className="font-display flex items-center gap-2 text-lg font-bold">
          <ListChecks className="size-5 text-brand-violet" /> {t("roundBreakdown")}
        </h3>
        <ul className="mt-3 divide-y divide-border/70">
          {summary.rounds.map((round) => {
            const answered = round.answered;
            const seconds =
              round.timeMs !== null ? `${(round.timeMs / 1000).toFixed(1)}s` : null;
            return (
              <li key={round.roundNo} className="flex items-start gap-3 py-3">
                <span
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                    round.isCorrect
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : answered
                        ? "bg-destructive/10 text-destructive"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {round.isCorrect ? (
                    <CheckCircle2 className="size-4" />
                  ) : answered ? (
                    <XCircle className="size-4" />
                  ) : (
                    round.roundNo
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      #{round.roundNo} · {nav(KIND_KEY[round.kind])}
                    </p>
                    <span
                      className={cn(
                        "font-mono text-sm font-bold tabular-nums",
                        round.isCorrect ? "text-emerald-600 dark:text-emerald-300" : "text-muted-foreground",
                      )}
                    >
                      {round.isCorrect ? `+${numberFormat.format(round.score)}` : "0"}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {t("result")}:{" "}
                      {round.isCorrect
                        ? common("correct")
                        : answered
                          ? common("wrong")
                          : t("noAnswer")}
                    </span>
                    {!round.isCorrect && answered && round.correctAnswer ? (
                      <span className="font-medium text-foreground">
                        {gameT("correctAnswer", { answer: round.correctAnswer })}
                      </span>
                    ) : null}
                    {seconds ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" /> {gameT("answerTime")}: {seconds}
                      </span>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Amallar */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
        <Button type="button" variant="gradient" size="lg" onClick={onPlayAgain}>
          <RotateCcw className="size-5" /> {t("playAgain")}
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/leaderboard">
            <Trophy className="size-5" /> {t("leaderboard")}
          </Link>
        </Button>
        <Button asChild variant="ghost" size="lg">
          <Link href="/">
            <Home className="size-5" /> {t("goHome")}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
