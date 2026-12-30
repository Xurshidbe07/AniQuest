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

type DifficultyPresetId = "easy" | "medium" | "hard" | "mixed";

type DifficultyPreset = {
  id: DifficultyPresetId;
  difficulty: Difficulty;
  progressive: boolean;
};

const DIFFICULTY_PRESETS: readonly DifficultyPreset[] = [
  { id: "easy", difficulty: 1, progressive: false },
  { id: "medium", difficulty: 3, progressive: false },
  { id: "hard", difficulty: 5, progressive: false },
  { id: "mixed", difficulty: 3, progressive: true },
];

type RoundCount = (typeof ALLOWED_ROUNDS)[number];

type AnimeQuizInfo = {
  anime: { id: string; title: string; titleRomaji: string; year: number | null };
  totalQuestions: number;
  allowedRounds: number[];
};

type FeaturedAnimeItem = {
  id: string;
  title: string;
  titleRomaji: string;
  year: number | null;
  questionCount: number;
};

export function GameSetup({
  mode,
  loggedIn,
  timeLimitSec,
  animePicker = false,
  onStarted,
}: {
  mode: PlayableMode;
  loggedIn: boolean;
  timeLimitSec: number;
  /** Faqat trivia uchun: anime tanlash (savollarni bitta anime bilan cheklash). */
  animePicker?: boolean;
  onStarted: (data: StartGameResponse) => void;
}) {
  const t = useTranslations("play.setup");
  const tDifficulty = useTranslations("difficulty");
  const tErrors = useTranslations("errors");
  const tNav = useTranslations("nav");
  const locale = useLocale();

  const [difficultyPreset, setDifficultyPreset] = React.useState<DifficultyPresetId>("medium");
  const activePreset =
    DIFFICULTY_PRESETS.find((preset) => preset.id === difficultyPreset) ?? DIFFICULTY_PRESETS[1]!;
  const difficulty = activePreset.difficulty;
  const progressive = activePreset.progressive;

  const [rounds, setRounds] = React.useState<RoundCount>(10);
  const [starting, setStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inFlightRef = React.useRef(false);

  const [animeQuery, setAnimeQuery] = React.useState("");
  const [anime, setAnime] = React.useState<{ id: string; title: string } | null>(null);
  const [animeInfo, setAnimeInfo] = React.useState<AnimeQuizInfo | null>(null);
  const [animeChecking, setAnimeChecking] = React.useState(false);
  const [animeInfoError, setAnimeInfoError] = React.useState(false);
  const [featuredAnime, setFeaturedAnime] = React.useState<FeaturedAnimeItem[]>([]);

  React.useEffect(() => {
    if (!animePicker) return;
    const controller = new AbortController();
    fetch(`/api/anime/featured?locale=${locale}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as { items?: FeaturedAnimeItem[] };
      })
      .then((data) => {
        if (data && Array.isArray(data.items)) {
          setFeaturedAnime(data.items);
        }
      })
      .catch(() => {
        // ixtiyoriy tezkor ro‘yxat — xato bo‘lsa yashirin qoladi
      });
    return () => controller.abort();
  }, [animePicker, locale]);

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

  function clearAnime() {
    setAnime(null);
    setAnimeQuery("");
  }

  async function handleStart() {
    if (inFlightRef.current || animeBlocked) return;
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
          progressive,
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
                      {t("animeAvailable", { count: animeInfo.totalQuestions })}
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
              {featuredAnime.length > 0 ? (
                <div className="mt-2.5">
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    {t("animePopular")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {featuredAnime.map((item) => {
                      const selected = anime?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={starting}
                          onClick={() => {
                            if (selected) {
                              clearAnime();
                            } else {
                              setAnime({ id: item.id, title: item.title });
                              setAnimeQuery(item.title);
                            }
                          }}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                            selected
                              ? "border-brand-crimson bg-brand-crimson/10 text-brand-crimson"
                              : "border-border bg-background/70 text-foreground hover:border-brand-crimson/40 hover:bg-muted",
                          )}
                        >
                          {item.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </fieldset>
          ) : null}

          {/* Qiyinlik */}
          <fieldset>
            <legend className="text-sm font-semibold">{t("difficulty")}</legend>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DIFFICULTY_PRESETS.map((preset) => {
                const active = difficultyPreset === preset.id;
                const label = tDifficulty(preset.id);
                const subLabel = preset.progressive
                  ? tDifficulty("mixedHint")
                  : `×${DIFFICULTY_MULTIPLIERS[preset.difficulty]}`;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDifficultyPreset(preset.id)}
                    disabled={starting}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-2xl border px-2 py-3 text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
                      active
                        ? "border-brand-crimson bg-brand-crimson/10 shadow-lg shadow-brand-crimson/10"
                        : "border-border bg-background/60 hover:border-brand-crimson/40 hover:bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "font-display text-base leading-tight font-bold sm:text-lg",
                        active ? "text-brand-crimson" : "text-foreground",
                      )}
                    >
                      {label}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {subLabel}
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
                const unavailable = Boolean(animeInfo) && !animeInfo!.allowedRounds.includes(count);
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRounds(count)}
                    disabled={starting || unavailable}
                    title={unavailable ? t("animeNotEnough") : undefined}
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
              <span>
                {progressive
                  ? t("scoringMixed")
                  : t("scoring", { multiplier: difficultyMultiplier(difficulty) })}
              </span>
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
            disabled={starting || animeBlocked}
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
