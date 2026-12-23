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
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AutocompleteInput } from "@/components/game/autocomplete-input";
import { cn } from "@/lib/utils";
import { ALLOWED_ROUNDS, type Difficulty, type PlayableMode, type StartGameResponse } from "@/lib/game/types";
import { DIFFICULTY_MULTIPLIERS, difficultyMultiplier } from "@/lib/game/scoring";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import type { FranchiseQuiz } from "@/lib/trivia/franchise-quizzes";

const DIFFICULTIES: Difficulty[] = [1, 2, 3, 4, 5];

type RoundCount = (typeof ALLOWED_ROUNDS)[number];

type AnimeQuizInfo = {
  anime: { id: string; title: string; titleRomaji: string; year: number | null };
  totalQuestions: number;
  loreQuestions: number;
  allowedRounds: number[];
};

/** Yig‘ilgan holatda ko‘rinadigan franshiza testlari soni. */
const FRANCHISES_COLLAPSED = 8;

export function GameSetup({
  mode,
  loggedIn,
  timeLimitSec,
  animePicker = false,
  franchiseQuizzes = [],
  maxRounds,
  onStarted,
}: {
  mode: PlayableMode;
  loggedIn: boolean;
  timeLimitSec: number;
  /** Faqat trivia uchun: anime tanlash (savollarni bitta anime bilan cheklash). */
  animePicker?: boolean;
  /** Tayyor syujet testlari — bir bosishda tanlanadi. */
  franchiseQuizzes?: FranchiseQuiz[];
  /** Raundlar sonining yuqori chegarasi (masalan, tayyor openinglar soni). */
  maxRounds?: number;
  onStarted: (data: StartGameResponse) => void;
}) {
  const t = useTranslations("play.setup");
  const tErrors = useTranslations("errors");
  const tNav = useTranslations("nav");
  const locale = useLocale();

  const [difficulty, setDifficulty] = React.useState<Difficulty>(3);
  const [rounds, setRounds] = React.useState<RoundCount>(10);
  const [starting, setStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inFlightRef = React.useRef(false);

  const [animeQuery, setAnimeQuery] = React.useState("");
  const [anime, setAnime] = React.useState<{ id: string; title: string } | null>(null);
  const [animeInfo, setAnimeInfo] = React.useState<AnimeQuizInfo | null>(null);
  const [animeChecking, setAnimeChecking] = React.useState(false);
  const [animeInfoError, setAnimeInfoError] = React.useState(false);
  const [showAllFranchises, setShowAllFranchises] = React.useState(false);

  React.useEffect(() => {
    if (!anime) {
      setAnimeInfo(null);
      setAnimeChecking(false);
      setAnimeInfoError(false);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    setAnimeChecking(true);
    setAnimeInfo(null);
    setAnimeInfoError(false);

    fetch(`/api/anime/${encodeURIComponent(anime.id)}/quiz?locale=${locale}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("anime info failed");
        return (await response.json()) as AnimeQuizInfo;
      })
      .then((data) => {
        if (cancelled) return;
        setAnimeInfo(data);
        setAnimeChecking(false);
        const allowed = Array.isArray(data.allowedRounds) ? data.allowedRounds : [];
        setRounds((previous) => {
          if (allowed.includes(previous)) return previous;
          const fallback = [...allowed]
            .filter((value): value is RoundCount =>
              (ALLOWED_ROUNDS as readonly number[]).includes(value),
            )
            .sort((a, b) => b - a)[0];
          return fallback ?? previous;
        });
      })
      .catch((fetchError: unknown) => {
        if (cancelled) return;
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") return;
        setAnimeChecking(false);
        setAnimeInfoError(true);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [anime, locale]);

  const animeBlocked =
    Boolean(anime) &&
    (animeChecking || (animeInfo !== null && animeInfo.allowedRounds.length === 0));
  const overMaxRounds = (count: number) => maxRounds !== undefined && count > maxRounds;
  const startBlocked = animeBlocked || overMaxRounds(rounds);

  const visibleFranchises = showAllFranchises
    ? franchiseQuizzes
    : franchiseQuizzes.filter(
        (quiz, index) => index < FRANCHISES_COLLAPSED || quiz.animeId === anime?.id,
      );

  function clearAnime() {
    setAnime(null);
    setAnimeQuery("");
  }

  async function handleStart() {
    if (inFlightRef.current || startBlocked) return;
    inFlightRef.current = true;
    setStarting(true);
    setError(null);
    try {
      const response = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          difficulty,
          rounds,
          locale,
          ...(animePicker && anime ? { animeId: anime.id } : {}),
        }),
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
    <section className="mx-auto w-full max-w-2xl px-4 pt-4 pb-12 sm:px-6 sm:pt-5 lg:px-8">
      <Card className="ring-gradient card-glow overflow-hidden">
        <CardHeader className="px-5 pt-5 pb-3 sm:px-7 sm:pt-6">
          <div className="mb-1.5 flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-lg shadow-brand-crimson/20">
            <Gauge className="size-5" />
          </div>
          <CardTitle className="text-xl sm:text-2xl">{t("title")}</CardTitle>
          <CardDescription className="pretty mt-1 text-sm leading-relaxed">
            {t("subtitle")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 px-5 pb-5 sm:px-7 sm:pb-6">
          {/* Anime tanlash (faqat trivia) */}
          {animePicker ? (
            <fieldset>
              <legend className="text-sm font-semibold">{t("animeLabel")}</legend>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("animeHint")}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <AutocompleteInput
                    id="quiz-anime"
                    value={animeQuery}
                    onChange={(value) => {
                      setAnimeQuery(value);
                      if (anime && value !== anime.title) {
                        setAnime(null);
                      }
                    }}
                    onSelect={(selection) => {
                      setAnime({ id: selection.id, title: selection.label });
                    }}
                    endpoint="anime"
                    placeholder={t("animePlaceholder")}
                    ariaLabel={t("animeLabel")}
                    disabled={starting}
                  />
                </div>
                {anime ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={clearAnime}
                    disabled={starting}
                    aria-label={t("animeClear")}
                    title={t("animeClear")}
                  >
                    <X className="size-4" />
                  </Button>
                ) : null}
              </div>
              <div className="mt-2 min-h-5 text-xs" aria-live="polite">
                {anime && animeChecking ? (
                  <span className="text-muted-foreground">{t("animeChecking")}</span>
                ) : null}
                {anime && animeInfo ? (
                  animeInfo.allowedRounds.length > 0 ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {animeInfo.loreQuestions > 0
                        ? t("animeAvailableLore", {
                            count: animeInfo.totalQuestions,
                            lore: animeInfo.loreQuestions,
                          })
                        : t("animeAvailable", { count: animeInfo.totalQuestions })}
                    </span>
                  ) : (
                    <span className="text-destructive">{t("animeNotEnough")}</span>
                  )
                ) : null}
                {anime && animeInfoError ? (
                  <span className="text-destructive">{t("animeInfoError")}</span>
                ) : null}
                {!anime ? (
                  <span className="text-muted-foreground">{t("animeOptional")}</span>
                ) : null}
              </div>

              {franchiseQuizzes.length > 0 ? (
                <div className="mt-2.5">
                  <p className="text-xs font-medium text-muted-foreground">{t("franchiseQuizzes")}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5" data-testid="franchise-quizzes">
                    {visibleFranchises.map((quiz) => {
                      const active = anime?.id === quiz.animeId;
                      return (
                        <button
                          key={quiz.animeId}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            if (active) {
                              clearAnime();
                              return;
                            }
                            setAnime({ id: quiz.animeId, title: quiz.title });
                            setAnimeQuery(quiz.title);
                          }}
                          disabled={starting}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
                            active
                              ? "border-brand-crimson bg-brand-crimson/10 text-brand-crimson"
                              : "border-border bg-background/60 hover:border-brand-crimson/40 hover:bg-muted",
                          )}
                        >
                          {quiz.title}
                        </button>
                      );
                    })}
                    {franchiseQuizzes.length > FRANCHISES_COLLAPSED ? (
                      <button
                        type="button"
                        aria-expanded={showAllFranchises}
                        onClick={() => setShowAllFranchises((value) => !value)}
                        className="rounded-full px-3 py-1.5 text-xs font-semibold text-brand-teal outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {showAllFranchises
                          ? t("franchiseLess")
                          : t("franchiseMore", {
                              count: franchiseQuizzes.length - visibleFranchises.length,
                            })}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </fieldset>
          ) : null}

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
                        ? "border-brand-crimson bg-brand-crimson/10 shadow-lg shadow-brand-crimson/10"
                        : "border-border bg-background/60 hover:border-brand-crimson/40 hover:bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "font-display text-2xl leading-none font-bold",
                        active ? "text-brand-crimson" : "text-foreground",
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
                const unavailable =
                  (Boolean(animeInfo) && !animeInfo!.allowedRounds.includes(count)) ||
                  overMaxRounds(count);
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRounds(count)}
                    disabled={starting || unavailable}
                    title={
                      unavailable
                        ? t(overMaxRounds(count) ? "openingsNotEnough" : "animeNotEnough")
                        : undefined
                    }
                    className={cn(
                      "rounded-2xl border px-3 py-3.5 text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45",
                      active && !unavailable
                        ? "border-brand-teal bg-brand-teal/10 text-brand-teal shadow-lg shadow-brand-teal/10"
                        : "border-border bg-background/60 hover:border-brand-teal/40 hover:bg-muted",
                    )}
                  >
                    {t("roundsCount", { count })}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Qoidalar eslatmasi */}
          <div className="space-y-2 rounded-2xl border border-border bg-surface/70 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-2">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-crimson" />
              <span>{t("scoring", { multiplier: difficultyMultiplier(difficulty) })}</span>
            </p>
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-brand-teal" />
              <span>{t("timer", { seconds: timeLimitSec })}</span>
            </p>
          </div>

          {/* Mehmon / a'zo eslatmasi */}
          <p className="flex items-start gap-2 rounded-2xl border border-dashed border-border px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            {loggedIn ? (
              <UserRound className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            ) : (
              <LogIn className="mt-0.5 size-4 shrink-0 text-brand-teal" />
            )}
            <span>
              {loggedIn ? t("memberNote") : t("guestNote")}{" "}
              {!loggedIn ? (
                <Link href="/login" className="font-semibold text-brand-crimson hover:underline">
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
            disabled={starting || startBlocked}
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
