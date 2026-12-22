"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Clock,
  Gauge,
  Loader2,
  LogIn,
  Play,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ALLOWED_ROUNDS, type Difficulty, type PlayableMode, type StartGameResponse } from "@/lib/game/types";
import { DIFFICULTY_MULTIPLIERS, difficultyMultiplier } from "@/lib/game/scoring";
import { parseApiError, readJsonSafe } from "@/lib/client/api";

const DIFFICULTIES: Difficulty[] = [1, 2, 3, 4, 5];

export function GameSetup({
  mode,
  loggedIn,
  timeLimitSec,
  onStarted,
}: {
  mode: PlayableMode;
  loggedIn: boolean;
  timeLimitSec: number;
  onStarted: (data: StartGameResponse) => void;
}) {
  const t = useTranslations("play.setup");
  const tErrors = useTranslations("errors");
  const tNav = useTranslations("nav");
  const locale = useLocale();

  const [difficulty, setDifficulty] = React.useState<Difficulty>(3);
  const [rounds, setRounds] = React.useState<(typeof ALLOWED_ROUNDS)[number]>(10);
  const [starting, setStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inFlightRef = React.useRef(false);

  async function handleStart() {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setStarting(true);
    setError(null);
    try {
      const response = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, difficulty, rounds, locale }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        return;
      }
      onStarted(data as StartGameResponse);
    } catch {
      setError(tErrors("network"));
    } finally {
      inFlightRef.current = false;
      setStarting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-2xl px-4 pt-6 pb-14 sm:px-6 lg:px-8">
      <Card className="ring-gradient card-glow overflow-hidden">
        <CardHeader className="px-5 pt-6 sm:px-8 sm:pt-8">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-pink to-brand-violet text-white shadow-lg shadow-brand-pink/25">
            <Gauge className="size-6" />
          </div>
          <CardTitle className="text-2xl sm:text-3xl">{t("title")}</CardTitle>
          <CardDescription className="pretty mt-1 text-sm leading-relaxed">
            {t("subtitle")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 px-5 pb-7 sm:px-8 sm:pb-8">
          {/* Qiyinlik */}
          <fieldset>
            <legend className="text-sm font-semibold">{t("difficulty")}</legend>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {DIFFICULTIES.map((level) => {
                const active = difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDifficulty(level)}
                    disabled={starting}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-2xl border px-1 py-3 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
                      active
                        ? "border-brand-pink bg-brand-pink/10 shadow-lg shadow-brand-pink/10"
                        : "border-border bg-background/60 hover:border-brand-pink/40 hover:bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "font-display text-2xl leading-none font-bold",
                        active ? "text-brand-pink" : "text-foreground",
                      )}
                    >
                      {level}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      ×{DIFFICULTY_MULTIPLIERS[level]}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Raundlar */}
          <fieldset>
            <legend className="text-sm font-semibold">{t("rounds")}</legend>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {ALLOWED_ROUNDS.map((count) => {
                const active = rounds === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRounds(count)}
                    disabled={starting}
                    className={cn(
                      "rounded-2xl border px-3 py-3.5 text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
                      active
                        ? "border-brand-violet bg-brand-violet/10 text-brand-violet shadow-lg shadow-brand-violet/10 dark:text-brand-cyan"
                        : "border-border bg-background/60 hover:border-brand-violet/40 hover:bg-muted",
                    )}
                  >
                    {t("roundsCount", { count })}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Qoidalar eslatmasi */}
          <div className="space-y-2.5 rounded-2xl border border-border bg-surface/70 p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-2">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-pink" />
              <span>{t("scoring", { multiplier: difficultyMultiplier(difficulty) })}</span>
            </p>
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-brand-cyan" />
              <span>{t("timer", { seconds: timeLimitSec })}</span>
            </p>
          </div>

          {/* Mehmon / a'zo eslatmasi */}
          <p className="flex items-start gap-2 rounded-2xl border border-dashed border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {loggedIn ? (
              <UserRound className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            ) : (
              <LogIn className="mt-0.5 size-4 shrink-0 text-brand-violet" />
            )}
            <span>
              {loggedIn ? t("memberNote") : t("guestNote")}{" "}
              {!loggedIn ? (
                <Link href="/login" className="font-semibold text-brand-pink hover:underline">
                  {tNav("login")}
                </Link>
              ) : null}
            </span>
          </p>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <Button
            type="button"
            variant="gradient"
            size="lg"
            className="w-full"
            onClick={() => void handleStart()}
            disabled={starting}
          >
            {starting ? (
              <>
                <Loader2 className="size-5 animate-spin" /> {t("starting")}
              </>
            ) : (
              <>
                <Play className="size-5 fill-current" /> {t("start")}
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
