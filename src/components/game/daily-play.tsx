"use client";

import * as React from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  Flame,
  Lightbulb,
  Loader2,
  LogIn,
  LogOut,
  Music,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Star,
  TimerOff,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AutocompleteInput } from "@/components/game/autocomplete-input";
import { AudioSnippetPlayer } from "@/components/game/audio-snippet-player";
import { ReportButton } from "@/components/game/report-dialog";
import { RoundTimer } from "@/components/game/round-timer";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import { useAlignOnChange } from "@/lib/client/use-align-on-change";
import { buildDailyGrid, buildDailyPattern } from "@/lib/daily/share";
import type { DailyShareInfo, DailyStatus } from "@/lib/daily/types";
import { difficultyMultiplier } from "@/lib/game/scoring";
import {
  OPENING_STAGES,
  type AnswerResponse,
  type CharacterHint,
  type GameSummary,
  type HintResponse,
  type PublicCharacterRound,
  type PublicOpeningRound,
  type PublicRound,
  type PublicSessionState,
  type PublicTriviaRound,
  type RoundResult,
  type StartGameResponse,
} from "@/lib/game/types";
import { cn, formatLongDate } from "@/lib/utils";

type ResultView = {
  date: string;
  score: number;
  correctCount: number;
  totalRounds: number;
  grid: string;
  pattern: string;
  rank: number | null;
  totalPlayers: number;
  currentStreak: number;
  bestStreak: number;
  streakIncreased?: boolean;
  streakBroken?: boolean;
};

type FinishedFeedback = {
  result: RoundResult;
  nextRound: PublicRound | null;
  summary?: GameSummary;
};

function resultFromShare(share: DailyShareInfo): ResultView {
  return {
    date: share.date,
    score: share.score,
    correctCount: share.correctCount,
    totalRounds: share.totalRounds,
    grid: share.grid,
    pattern: share.pattern,
    rank: share.rank,
    totalPlayers: share.totalPlayers,
    currentStreak: share.currentStreak,
    bestStreak: share.bestStreak,
  };
}

function resultFromSummary(summary: GameSummary, fallback: DailyStatus): ResultView {
  const shareRounds = summary.rounds.map((item) => ({
    isCorrect: item.isCorrect,
    answered: item.answered,
  }));
  const daily = summary.daily;
  return {
    date: daily?.date ?? fallback.date,
    score: summary.score,
    correctCount: summary.correctCount,
    totalRounds: summary.totalRounds,
    grid: buildDailyGrid(shareRounds),
    pattern: buildDailyPattern(shareRounds),
    rank: daily?.rank ?? null,
    totalPlayers: daily?.totalPlayers ?? fallback.totalPlayers,
    currentStreak: daily?.currentStreak ?? fallback.stats.currentStreak,
    bestStreak: daily?.bestStreak ?? fallback.stats.bestStreak,
    streakIncreased: daily?.streakIncreased,
    streakBroken: daily?.streakBroken,
  };
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

function useCountdown(target: string): number {
  const compute = React.useCallback(
    () => Math.max(0, new Date(target).getTime() - Date.now()),
    [target],
  );
  const [remaining, setRemaining] = React.useState(0);
  React.useEffect(() => {
    setRemaining(compute());
    const id = window.setInterval(() => setRemaining(compute()), 1000);
    return () => window.clearInterval(id);
  }, [compute]);
  return remaining;
}

function asCharacter(round: PublicRound | null | undefined): PublicCharacterRound | null {
  return round && round.kind === "character" ? round : null;
}
function asOpening(round: PublicRound | null | undefined): PublicOpeningRound | null {
  return round && round.kind === "opening" ? round : null;
}

export function DailyPlay({
  initialStatus,
  loggedIn,
}: {
  initialStatus: DailyStatus;
  loggedIn: boolean;
}) {
  const t = useTranslations("daily");
  const tGame = useTranslations("play.game");
  const tCharacter = useTranslations("play.character");
  const tOpening = useTranslations("play.opening");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();

  const [status, setStatus] = React.useState<DailyStatus>(initialStatus);
  const [phase, setPhase] = React.useState<"landing" | "playing" | "result">(() =>
    initialStatus.played && initialStatus.share ? "result" : "landing",
  );
  const [result, setResult] = React.useState<ResultView | null>(() =>
    initialStatus.played && initialStatus.share ? resultFromShare(initialStatus.share) : null,
  );
  const [session, setSession] = React.useState<PublicSessionState | null>(null);
  const [round, setRound] = React.useState<PublicRound | null>(null);

  // Qahramon raundi holati
  const [imageUrl, setImageUrl] = React.useState("");
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const [revealLevel, setRevealLevel] = React.useState(1);
  const [hints, setHints] = React.useState<CharacterHint[]>([]);
  const [hintsUsed, setHintsUsed] = React.useState(0);
  // Opening raundi holati
  const [audioUrl, setAudioUrl] = React.useState("");
  const [stageSec, setStageSec] = React.useState(3);
  const [stageNo, setStageNo] = React.useState(0);

  // Umumiy javob holati
  const [answer, setAnswer] = React.useState("");
  const [bonus, setBonus] = React.useState("");
  const [selectedOptionId, setSelectedOptionId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<FinishedFeedback | null>(null);
  const [retry, setRetry] = React.useState<RoundResult | null>(null);
  const [locked, setLocked] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [requestingHint, setRequestingHint] = React.useState(false);
  const [finishing, setFinishing] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState<"ok" | "fail" | null>(null);

  const panelRef = useAlignOnChange<HTMLElement>(
    phase === "playing" && round ? `${session?.id}:${round.roundNo}` : null,
  );
  const inFlightRef = React.useRef(false);
  const advanceRef = React.useRef<() => void>(() => {});
  const keyHandlerRef = React.useRef<(event: KeyboardEvent) => void>(() => {});
  const remainingMs = useCountdown(status.nextResetAt);

  const formattedDate = React.useMemo(
    () => formatLongDate(status.date, locale),
    [locale, status.date],
  );

  /* ────────────────────────── Round lifecycle ────────────────────────── */

  function beginRound(nextSession: PublicSessionState, nextRound: PublicRound) {
    setSession(nextSession);
    setRound(nextRound);
    setAnswer("");
    setBonus("");
    setSelectedOptionId(null);
    setFeedback(null);
    setRetry(null);
    setLocked(false);
    setSubmitting(false);
    setRequestingHint(false);
    setFinishing(false);
    setError(null);
    setHints([]);
    setHintsUsed(0);

    if (nextRound.kind === "character") {
      setImageUrl(nextRound.imageUrl);
      setImageLoaded(false);
      setRevealLevel(nextRound.revealLevel);
    } else if (nextRound.kind === "opening") {
      setAudioUrl(nextRound.audioUrl);
      setStageSec(nextRound.stageSec);
      setStageNo(nextRound.stageNo);
    }
    setPhase("playing");
  }

  function finishToResult(summary: GameSummary) {
    const view = resultFromSummary(summary, status);
    setResult(view);
    setStatus((previous) => ({
      ...previous,
      played: true,
      canResume: false,
      activeSessionId: null,
      stats: {
        ...previous.stats,
        currentStreak: view.currentStreak,
        bestStreak: view.bestStreak,
        dailyCompleted: previous.stats.dailyCompleted + 1,
        lastPlayedDate: view.date,
      },
    }));
    setPhase("result");
    setRound(null);
    setFeedback(null);
    setRetry(null);
    setLocked(true);
    setFinishing(false);
    setSubmitting(false);
    window.scrollTo({ top: 0 });
  }

  async function refreshStatus() {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch("/api/daily", { cache: "no-store" });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        return;
      }
      const next = data as DailyStatus;
      setStatus(next);
      if (next.played && next.share) {
        setResult(resultFromShare(next.share));
        setPhase("result");
      } else {
        setPhase("landing");
      }
    } catch {
      setError(tErrors("network"));
    } finally {
      setRefreshing(false);
    }
  }

  async function startChallenge() {
    if (starting || !loggedIn) return;
    setStarting(true);
    setError(null);
    try {
      const response = await fetch("/api/daily/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        const code = parseApiError(data).code;
        if (code === "dailyAlreadyPlayed") {
          await refreshStatus();
          return;
        }
        setError(tErrors(code));
        return;
      }
      const payload = data as StartGameResponse;
      beginRound(payload.session, payload.round);
    } catch {
      setError(tErrors("network"));
    } finally {
      setStarting(false);
    }
  }

  /* ────────────────────────── Answer flow ────────────────────────── */

  async function submitAnswer(raw: string, allowEmpty = false) {
    if (!round || !session || inFlightRef.current || feedback) return;
    const clean = raw.trim();
    if (!clean && !allowEmpty) return;

    inFlightRef.current = true;
    setLocked(true);
    setSubmitting(true);
    setError(null);
    try {
      const body: Record<string, unknown> = { roundNo: round.roundNo, answer: clean };
      if (round.kind === "opening" && bonus.trim()) body.bonus = bonus.trim();
      const response = await fetch(`/api/games/${session.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        setLocked(false);
        return;
      }
      const payload = data as AnswerResponse;
      setSession(payload.session);

      const nextResult = payload.result;
      if (round.kind === "character") {
        if (nextResult.imageUrl) {
          setImageUrl(nextResult.imageUrl);
          setImageLoaded(false);
        }
        if (nextResult.revealLevel) setRevealLevel(nextResult.revealLevel);
        if (!nextResult.finishedRound) {
          setRetry(nextResult);
          setAnswer("");
          setLocked(false);
          return;
        }
      }

      setFeedback({
        result: nextResult,
        nextRound: payload.nextRound,
        summary: payload.summary,
      });
    } catch {
      setError(tErrors("network"));
      setLocked(false);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  async function submitOption(optionId: string | null) {
    if (!round || !session || round.kind !== "trivia" || inFlightRef.current || feedback) return;
    inFlightRef.current = true;
    setSelectedOptionId(optionId);
    setLocked(true);
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${session.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundNo: round.roundNo, answer: optionId ?? "" }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        setSelectedOptionId(null);
        setLocked(false);
        return;
      }
      const payload = data as AnswerResponse;
      setSession(payload.session);
      setFeedback({
        result: payload.result,
        nextRound: payload.nextRound,
        summary: payload.summary,
      });
    } catch {
      setError(tErrors("network"));
      setSelectedOptionId(null);
      setLocked(false);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  async function finalizeFromServer() {
    if (!session || finishing) return;
    setFinishing(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${session.id}/finish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        setFinishing(false);
        return;
      }
      const nextSummary = (data as { summary?: GameSummary }).summary;
      if (nextSummary) finishToResult(nextSummary);
      else setFinishing(false);
    } catch {
      setError(tErrors("network"));
      setFinishing(false);
    }
  }

  function advance() {
    if (!feedback || finishing) return;
    if (feedback.nextRound && session) {
      beginRound(session, feedback.nextRound);
      return;
    }
    if (feedback.summary) {
      finishToResult(feedback.summary);
      return;
    }
    void finalizeFromServer();
  }
  advanceRef.current = advance;

  async function requestHint() {
    if (!round || !session || locked || requestingHint || feedback) return;
    if (round.kind === "character" && hintsUsed >= round.maxHints) return;
    if (round.kind === "opening" && stageNo >= round.maxStageNo) return;
    if (round.kind === "trivia") return;

    setRequestingHint(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${session.id}/hint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundNo: round.roundNo }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        return;
      }
      const payload = (data as { hint?: HintResponse }).hint;
      if (!payload) return;
      setHintsUsed(payload.hintsUsed);
      if (round.kind === "character") {
        if (payload.imageUrl) {
          setImageUrl(payload.imageUrl);
          setImageLoaded(false);
        }
        if (typeof payload.revealLevel === "number") setRevealLevel(payload.revealLevel);
        const hint = payload.hint;
        if (hint) {
          setHints((previous) =>
            [...previous.filter((item) => item.index !== hint.index), hint].sort(
              (a, b) => a.index - b.index,
            ),
          );
        }
      } else {
        if (payload.audioUrl) setAudioUrl(payload.audioUrl);
        if (typeof payload.stageSec === "number") setStageSec(payload.stageSec);
        if (typeof payload.revealLevel === "number") setStageNo(payload.revealLevel);
      }
    } catch {
      setError(tErrors("network"));
    } finally {
      setRequestingHint(false);
    }
  }

  /* ────────────────────────── Keyboard ────────────────────────── */

  keyHandlerRef.current = (event: KeyboardEvent) => {
    if (phase !== "playing" || !round) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable === true;
    if (typing) return;

    if (feedback) {
      if (event.key !== "Enter" || event.repeat) return;
      if (tag === "BUTTON" || tag === "A") return;
      event.preventDefault();
      advanceRef.current();
      return;
    }

    if (round.kind === "trivia" && !locked && !submitting && !event.repeat) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const index = ["1", "2", "3", "4"].indexOf(event.key);
      if (index >= 0) {
        const option = round.options[index];
        if (option) {
          event.preventDefault();
          void submitOption(option.id);
        }
      }
    }
  };

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      keyHandlerRef.current(event);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* ────────────────────────── Share helpers ────────────────────────── */

  function buildShareText(view: ResultView): string {
    return t("shareText", {
      date: view.date,
      grid: view.grid,
      score: view.correctCount,
      points: view.score,
      streak: view.currentStreak,
    });
  }

  function ogImageUrl(view: ResultView): string {
    const params = new URLSearchParams({
      score: String(view.score),
      streak: String(view.currentStreak),
      pattern: view.pattern,
    });
    return `/api/daily/share/${view.date}?${params.toString()}`;
  }

  async function copyShare() {
    if (!result) return;
    const text = buildShareText(result);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (!ok) throw new Error("copy failed");
      }
      setCopied("ok");
      window.setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied("fail");
    }
  }

  async function downloadCard() {
    if (!result) return;
    try {
      const response = await fetch(ogImageUrl(result));
      if (!response.ok) throw new Error("download failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `anime-quiz-daily-${result.date}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      window.open(ogImageUrl(result), "_blank", "noopener,noreferrer");
    }
  }

  function handleLeave() {
    if (window.confirm(tGame("leaveConfirm"))) {
      router.push("/");
    }
  }

  /* ────────────────────────── Result screen ────────────────────────── */

  if (phase === "result" && result) {
    const countdown = formatCountdown(remainingMs);
    const ogUrl = ogImageUrl(result);
    const streakMessage = result.streakIncreased
      ? t("streakIncreased", { count: result.currentStreak })
      : result.streakBroken
        ? t("streakBroken")
        : t("streakSame", { count: result.currentStreak });

    return (
      <section className="mx-auto w-full max-w-2xl px-4 pt-6 pb-14 sm:px-6 lg:px-8">
        <div className="animate-pop-in ring-gradient card-glow relative overflow-hidden rounded-3xl">
          <div className="relative space-y-5 rounded-[calc(1.5rem-1.5px)] bg-card/95 p-5 sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="brand" className="gap-1.5">
                  <CalendarDays className="size-3.5" /> {formattedDate}
                </Badge>
                <h2 className="font-display mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  {result.streakIncreased || result.streakBroken
                    ? t("resultTitle")
                    : t("alreadyPlayed")}
                </h2>
                <p className="pretty mt-1 text-sm text-muted-foreground">
                  {result.streakIncreased || result.streakBroken
                    ? t("resultSubtitle")
                    : t("alreadyPlayedDesc")}
                </p>
              </div>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-lg shadow-brand-crimson/20">
                <Trophy className="size-6" />
              </span>
            </div>

            {result.streakIncreased ? (
              <div className="animate-pop-in flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <Flame className="size-4 shrink-0" /> {streakMessage}
              </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="row-span-3 grid grid-rows-subgrid justify-items-center gap-1 rounded-2xl border border-brand-crimson/25 bg-brand-crimson/10 px-2 py-3 text-center sm:p-4">
                <p className="text-xs font-medium text-muted-foreground">{t("score")}</p>
                <p className="font-display text-2xl font-extrabold sm:text-3xl text-brand-crimson tabular-nums">
                  {result.score}
                </p>
                <p className="text-xs text-muted-foreground">
                  {result.correctCount}/{result.totalRounds} {tCommon("correct").toLowerCase()}
                </p>
              </div>
              <div className="row-span-3 grid grid-rows-subgrid justify-items-center gap-1 rounded-2xl border border-brand-teal/25 bg-brand-teal/10 px-2 py-3 text-center sm:p-4">
                <p className="text-xs font-medium text-muted-foreground">{t("rank")}</p>
                <p className="font-display text-2xl font-extrabold sm:text-3xl text-brand-teal tabular-nums">
                  {result.rank ? t("rankValue", { rank: result.rank }) : "—"}
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="size-3" /> {result.totalPlayers}
                </p>
              </div>
              <div className="row-span-3 grid grid-rows-subgrid justify-items-center gap-1 rounded-2xl border border-brand-amber/30 bg-brand-amber/10 px-2 py-3 text-center sm:p-4">
                <p className="text-xs font-medium text-muted-foreground">{t("streak")}</p>
                <p className="font-display text-2xl font-extrabold sm:text-3xl text-amber-700 tabular-nums dark:text-brand-amber">
                  {t("streakDays", { count: result.currentStreak })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("bestStreak")}: {result.bestStreak}
                </p>
              </div>
            </div>

            {/* Emoji-grid */}
            <div className="rounded-2xl border border-border bg-surface/60 p-4">
              <div
                role="img"
                aria-label={`${t("gridLabel")}: ${result.grid}`}
                className="flex items-center justify-center gap-2 text-3xl sm:gap-3 sm:text-4xl"
              >
                {Array.from(result.grid).map((cell, index) => (
                  <span key={index} aria-hidden className="select-all">
                    {cell}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                {(["character", "opening", "trivia"] as const).map((kind) => (
                  <span key={kind}>{t(`rounds.${kind}`)}</span>
                ))}
              </div>
            </div>

            {/* OG kartochka */}
            <div className="overflow-hidden rounded-2xl border border-border bg-muted/40">
              <Image
                src={ogUrl}
                alt={t("shareImageAlt", {
                  score: result.correctCount,
                  streak: result.currentStreak,
                })}
                width={1200}
                height={630}
                unoptimized
                className="h-auto w-full"
              />
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                type="button"
                variant="gradient"
                size="lg"
                className="sm:flex-1"
                onClick={() => void copyShare()}
              >
                {copied === "ok" ? (
                  <Check className="size-4" />
                ) : (
                  <Share2 className="size-4" />
                )}
                {copied === "ok" ? t("shareCopied") : t("share")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => void downloadCard()}
              >
                <Download className="size-4" /> {t("downloadCard")}
              </Button>
            </div>

            {copied === "fail" ? (
              <p role="alert" className="text-xs text-destructive">
                {t("shareFailed")}
              </p>
            ) : null}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button asChild variant="secondary" size="lg" className="sm:flex-1">
                <Link href="/leaderboard?scope=daily">
                  <Trophy className="size-4" /> {t("viewLeaderboard")}
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="sm:flex-1">
                <Link href="/">
                  {tCommon("back")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" />
              {t("nextChallenge", { time: countdown })}
            </p>
          </div>
        </div>
      </section>
    );
  }

  /* ────────────────────────── Landing ────────────────────────── */

  if (phase !== "playing" || !round || !session) {
    return (
      <section className="mx-auto w-full max-w-2xl px-4 pt-6 pb-14 sm:px-6 lg:px-8">
        <Card className="ring-gradient card-glow overflow-hidden">
          <CardHeader className="px-5 pt-6 sm:px-8 sm:pt-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-teal-deep to-brand-crimson-deep text-white shadow-lg shadow-brand-teal/25">
                <CalendarDays className="size-6" />
              </span>
              <Badge variant="outline" className="gap-1.5 font-mono">
                <CalendarDays className="size-3" />
                {formattedDate}
              </Badge>
            </div>
            <CardTitle className="text-xl sm:text-2xl">{t("roundsInfo")}</CardTitle>
          </CardHeader>

          <CardContent className="space-y-5 px-5 pb-7 sm:px-8 sm:pb-8">
            {!loggedIn ? (
              <div className="space-y-4 rounded-2xl border border-brand-teal/25 bg-brand-teal/5 p-5 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-teal/15 text-brand-teal">
                  <LogIn className="size-6" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">{t("guestTitle")}</h2>
                  <p className="pretty mt-1 text-sm text-muted-foreground">{t("guestDescription")}</p>
                </div>
                <Button asChild variant="gradient" size="lg" className="w-full">
                  <Link href="/login">{t("loginCta")}</Link>
                </Button>
              </div>
            ) : !status.challengeReady ? (
              <div className="space-y-4 rounded-2xl border border-dashed border-border p-5 text-center">
                <p className="text-sm text-muted-foreground">{t("notReady")}</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void refreshStatus()}
                  disabled={refreshing}
                >
                  {refreshing ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <RefreshCw className="size-4" />
                  )}
                  {t("refresh")}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-2xl border border-border bg-surface/60 p-3">
                    <Flame className="mx-auto size-4 text-brand-amber" />
                    <p className="font-display mt-1 text-xl font-bold tabular-nums">
                      {status.stats.currentStreak}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{t("streak")}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-surface/60 p-3">
                    <Star className="mx-auto size-4 text-brand-crimson" />
                    <p className="font-display mt-1 text-xl font-bold tabular-nums">
                      {status.stats.bestStreak}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{t("bestStreak")}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-surface/60 p-3">
                    <Users className="mx-auto size-4 text-brand-teal" />
                    <p className="font-display mt-1 text-xl font-bold tabular-nums">
                      {status.totalPlayers}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{t("players")}</p>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-border bg-surface/70 p-4 text-xs leading-relaxed text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground">{t("rulesTitle")}</p>
                  <p className="flex items-start gap-2">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand-teal" />
                    <span>{t("ruleOne")}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Star className="mt-0.5 size-4 shrink-0 text-brand-crimson" />
                    <span>{t("ruleTwo")}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Flame className="mt-0.5 size-4 shrink-0 text-brand-amber" />
                    <span>{t("ruleThree")}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Trophy className="mt-0.5 size-4 shrink-0 text-brand-teal" />
                    <span>{t("ruleFour")}</span>
                  </p>
                </div>

                <Button
                  type="button"
                  variant="gradient"
                  size="lg"
                  className="w-full"
                  onClick={() => void startChallenge()}
                  disabled={starting}
                >
                  {starting ? (
                    <>
                      <Loader2 className="size-5 animate-spin" /> {t("starting")}
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-5" />{" "}
                      {status.canResume ? t("resume") : t("start")}
                    </>
                  )}
                </Button>
              </>
            )}

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>
    );
  }

  /* ────────────────────────── Playing ────────────────────────── */

  const characterRound = asCharacter(round);
  const openingRound = asOpening(round);
  const triviaRound: PublicTriviaRound | null = round.kind === "trivia" ? round : null;
  const roundResult = feedback?.result ?? null;
  const isLastRound = round.roundNo >= session.totalRounds;

  function hintText(hint: CharacterHint): string {
    if (hint.type === "firstLetter") {
      return tCharacter("hintFirstLetter", {
        letter: hint.firstLetter,
        length: hint.nameLength,
      });
    }
    if (hint.type === "genre") return tCharacter("hintGenre", { value: String(hint.value) });
    return tCharacter("hintYear", { value: String(hint.value) });
  }

  const hintsExhausted = characterRound ? hintsUsed >= characterRound.maxHints : false;
  const stageExhausted = openingRound ? stageNo >= openingRound.maxStageNo : false;
  const nextStageIndex = openingRound
    ? Math.min(stageNo + 1, OPENING_STAGES.length - 1)
    : 0;
  const nextStageSec = OPENING_STAGES[nextStageIndex] ?? 15;

  return (
    <section
      ref={panelRef}
      className="mx-auto w-full max-w-2xl scroll-mt-[65px] px-4 py-4 pb-14 sm:px-6 sm:py-6 lg:px-8"
    >
      {/* Yuqori panel */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleLeave}
          className="-ml-2 text-muted-foreground"
        >
          <LogOut className="size-4" /> {tGame("leave")}
        </Button>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Badge variant="outline" className="gap-1 font-mono">
            <CalendarDays className="size-3" />
            {tCommon("roundOf", { current: round.roundNo, total: session.totalRounds })}
          </Badge>
          <Badge variant="brand" className="font-mono">
            <Star className="size-3 fill-current" />
            {tGame("score")}: {session.score}
          </Badge>
        </div>
      </div>

      {/* Jarayon chizig‘i */}
      <div
        role="progressbar"
        aria-label={tGame("progress")}
        aria-valuemin={1}
        aria-valuemax={session.totalRounds}
        aria-valuenow={round.roundNo}
        className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-teal-deep to-brand-crimson-deep transition-[width] duration-500"
          style={{ width: `${Math.min(100, (round.roundNo / session.totalRounds) * 100)}%` }}
        />
      </div>

      <div className="mb-4 rounded-2xl border border-border bg-card/90 p-4 shadow-sm">
        <RoundTimer
          key={`${round.roundNo}-${round.servedAt}`}
          servedAt={round.servedAt}
          deadlineAt={round.deadlineAt}
          timeLimitSec={round.timeLimitSec}
          paused={locked || Boolean(feedback)}
          onExpire={() => {
            if (round.kind === "trivia") void submitOption(null);
            else void submitAnswer("", true);
          }}
        />
      </div>

      {/* ── Qahramon raundi ── */}
      {characterRound ? (
        <div className="space-y-4">
          <div className="mx-auto w-full max-w-[280px]">
            <div className="ring-gradient card-glow relative overflow-hidden rounded-3xl bg-slate-950">
              <div className="relative aspect-[4/5] w-full overflow-hidden">
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-950"
                />
                {imageUrl ? (
                  <Image
                    key={imageUrl}
                    src={imageUrl}
                    alt={tCharacter("imageAlt")}
                    fill
                    unoptimized
                    priority
                    draggable={false}
                    sizes="280px"
                    onLoad={() => setImageLoaded(true)}
                    className={cn(
                      "object-cover transition-opacity duration-500 select-none",
                      imageLoaded ? "opacity-100" : "opacity-0",
                    )}
                  />
                ) : null}
                {!imageLoaded ? (
                  <div aria-hidden className="shimmer absolute inset-0 bg-slate-900/80" />
                ) : null}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pt-10 pb-2.5 text-[11px] font-medium text-white/90">
                  <span>{tCharacter("revealNote", { level: revealLevel })}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono backdrop-blur">
                    ×{difficultyMultiplier(session.difficulty)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── Opening raundi ── */}
      {openingRound ? (
        <div className="ring-gradient card-glow relative mb-4 overflow-hidden rounded-3xl">
          <div className="relative space-y-4 rounded-[calc(1.5rem-1.5px)] bg-card/95 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="secondary" className="gap-1.5 font-medium">
                <Music className="size-3.5 text-brand-teal" /> {t("rounds.opening")}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {tOpening("stageProgress", {
                  current: stageNo + 1,
                  total: openingRound.maxStageNo + 1,
                })}
              </span>
            </div>
            <div className="flex items-center gap-1.5" aria-hidden>
              {OPENING_STAGES.map((seconds, index) => (
                <span
                  key={seconds}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    index <= stageNo
                      ? "bg-gradient-to-r from-brand-teal-deep to-brand-crimson-deep"
                      : "bg-secondary",
                  )}
                />
              ))}
            </div>
            <AudioSnippetPlayer
              key={`${round.roundNo}-${audioUrl}`}
              src={audioUrl}
              stageSec={stageSec}
              disabled={locked || Boolean(feedback)}
            />
          </div>
        </div>
      ) : null}

      {/* ── Trivia raundi ── */}
      {triviaRound ? (
        <div className="mb-4 space-y-4 rounded-2xl border border-border bg-card/90 p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary" className="gap-1.5 font-medium">
              <Sparkles className="size-3.5 text-brand-teal" /> {t("rounds.trivia")}
            </Badge>
            <span className="text-xs text-muted-foreground">{triviaRound.category}</span>
          </div>
          <h2 className="font-display text-lg leading-snug font-bold text-balance sm:text-xl">
            {triviaRound.question}
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label={tGame("answerLabel")}>
            {triviaRound.options.map((option, index) => {
              const isSelected = selectedOptionId === option.id;
              const isCorrectOption = roundResult?.correctOptionId === option.id;
              const showState = Boolean(roundResult);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => void submitOption(option.id)}
                  disabled={locked || submitting || Boolean(feedback)}
                  aria-pressed={isSelected}
                  className={cn(
                    "group flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-left text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-default",
                    showState && isCorrectOption
                      ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                      : showState && isSelected
                        ? "border-destructive/60 bg-destructive/15 text-destructive"
                        : !showState
                          ? "border-border bg-background/70 hover:border-brand-teal/50 hover:bg-muted active:scale-[0.99]"
                          : "border-border bg-background/50 opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold",
                      showState && isCorrectOption
                        ? "bg-emerald-500 text-white"
                        : showState && isSelected
                          ? "bg-destructive text-white"
                          : "bg-muted text-muted-foreground group-hover:bg-brand-teal/15 group-hover:text-brand-teal",
                    )}
                  >
                    {showState && isCorrectOption ? (
                      <Check className="size-3.5" />
                    ) : showState && isSelected ? (
                      <XCircle className="size-3.5" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1 pt-0.5">{option.text}</span>
                </button>
              );
            })}
          </div>
          {!feedback ? (
            <p className="text-center text-xs text-muted-foreground pointer-coarse:hidden">{tGame("keyboardTrivia")}</p>
          ) : null}
        </div>
      ) : null}

      {/* ── Natija yoki javob kiritish ── */}
      {roundResult ? (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "animate-pop-in rounded-2xl border p-4 sm:p-5",
            roundResult.correct
              ? "border-emerald-500/30 bg-emerald-500/10"
              : "border-destructive/30 bg-destructive/10",
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-2xl",
                roundResult.correct
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  : "bg-destructive/15 text-destructive",
              )}
            >
              {roundResult.correct ? (
                <CheckCircle2 className="size-5" />
              ) : roundResult.timedOut ? (
                <TimerOff className="size-5" />
              ) : (
                <XCircle className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">
                  {roundResult.correct
                    ? tGame("correctTitle")
                    : roundResult.timedOut
                      ? tGame("timeUpTitle")
                      : tGame("wrongTitle")}
                </h3>
                {roundResult.correct ? (
                  <Badge variant="success" className="text-xs tabular-nums">
                    +{roundResult.score} {tCommon("points")}
                  </Badge>
                ) : null}
              </div>

              {roundResult.kind !== "trivia" || !roundResult.explanation ? (
                <p className="mt-1.5 text-sm font-semibold">
                  {tGame("correctAnswer", { answer: roundResult.correctAnswer ?? "—" })}
                </p>
              ) : null}

              {roundResult.kind === "opening" && roundResult.songTitle ? (
                <dl className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                  <div className="flex gap-1.5">
                    <dt className="font-medium text-foreground">{tOpening("songLabel")}:</dt>
                    <dd>{roundResult.songTitle}</dd>
                  </div>
                  {roundResult.artist ? (
                    <div className="flex gap-1.5">
                      <dt className="font-medium text-foreground">{tOpening("artistLabel")}:</dt>
                      <dd>{roundResult.artist}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}

              {roundResult.kind === "opening" &&
              roundResult.bonusCorrect !== null &&
              roundResult.bonusCorrect !== undefined ? (
                <p
                  className={cn(
                    "mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                    roundResult.bonusCorrect
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {roundResult.bonusCorrect ? (
                    <CheckCircle2 className="size-3.5" />
                  ) : (
                    <XCircle className="size-3.5" />
                  )}
                  {tOpening("bonusLabel")}:{" "}
                  {roundResult.bonusCorrect ? tCommon("correct") : tCommon("wrong")}
                </p>
              ) : null}

              {roundResult.explanation ? (
                <p className="pretty mt-2 text-xs leading-relaxed text-muted-foreground">
                  {roundResult.kind === "opening" ? (
                    tOpening("songCredit", { source: roundResult.explanation })
                  ) : (
                    <>
                      <span className="font-medium">{tGame("explanation")}:</span>{" "}
                      {roundResult.explanation}
                    </>
                  )}
                </p>
              ) : null}

              {roundResult.suspicious ? (
                <p className="mt-1 text-xs text-muted-foreground">{tGame("suspicious")}</p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="gradient"
                  size="lg"
                  onClick={advance}
                  disabled={finishing}
                  autoFocus
                >
                  {finishing ? <Loader2 className="size-4 animate-spin" /> : null}
                  {feedback?.nextRound
                    ? tGame("nextRound")
                    : isLastRound
                      ? t("resultTitle")
                      : tGame("finish")}
                  {!finishing ? <ArrowRight className="size-4" /> : null}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {feedback?.nextRound
                    ? tCommon("roundOf", {
                        current: feedback.nextRound.roundNo,
                        total: session.totalRounds,
                      })
                    : tCommon("finish")}
                </span>
                <ReportButton
                  targetId={`${session.id}:${round.roundNo}`}
                  compact
                  className="ml-auto"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {characterRound ? (
            <>
              {retry ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="animate-pop-in flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
                >
                  <RotateCcw className="mt-0.5 size-4 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">{tGame("wrongRetry")}</p>
                    {typeof retry.attemptsLeft === "number" ? (
                      <p className="text-xs opacity-90">
                        {tGame("attempts", { count: retry.attemptsLeft })}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {hints.length > 0 ? (
                <div className="flex flex-wrap gap-2" aria-live="polite">
                  {hints.map((hint) => (
                    <span
                      key={hint.index}
                      className="animate-pop-in inline-flex items-center gap-1.5 rounded-full border border-brand-teal/25 bg-brand-teal/10 px-3 py-1.5 text-xs font-medium"
                    >
                      <Lightbulb className="size-3.5 shrink-0 text-brand-teal" />
                      {hintText(hint)}
                    </span>
                  ))}
                </div>
              ) : null}

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!locked && answer.trim()) void submitAnswer(answer);
                }}
                className="space-y-3 rounded-2xl border border-border bg-card/90 p-4 shadow-sm"
              >
                <AutocompleteInput
                  key={round.roundNo}
                  id="daily-character-answer"
                  value={answer}
                  onChange={setAnswer}
                  endpoint="characters"
                  placeholder={tCharacter("guessPlaceholder")}
                  ariaLabel={tGame("answerLabel")}
                  disabled={locked}
                  autoFocus
                />
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    type="submit"
                    variant="gradient"
                    size="lg"
                    className="sm:flex-1"
                    disabled={locked || !answer.trim()}
                  >
                    {submitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                    {submitting ? tGame("submitting") : tGame("submit")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => void requestHint()}
                    disabled={locked || requestingHint || hintsExhausted}
                  >
                    {requestingHint ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Lightbulb className="size-4" />
                    )}
                    {hintsExhausted ? tCharacter("hintUnavailable") : tCharacter("hintNext")}
                  </Button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Lightbulb className="size-3.5" />
                    {tCharacter("hintsLeft", { used: hintsUsed, max: characterRound.maxHints })}
                  </span>
                  <span className="pointer-coarse:hidden">{tGame("keyboardCharacter")}</span>
                </div>
              </form>
            </>
          ) : null}

          {openingRound ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!locked && answer.trim()) void submitAnswer(answer);
              }}
              className="space-y-3 rounded-2xl border border-border bg-card/90 p-4 shadow-sm"
            >
              <AutocompleteInput
                key={round.roundNo}
                id="daily-opening-answer"
                value={answer}
                onChange={setAnswer}
                endpoint="anime"
                placeholder={tOpening("answerPlaceholder")}
                ariaLabel={tGame("answerLabel")}
                disabled={locked}
                autoFocus
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="daily-opening-bonus"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {tOpening("bonusLabel")}{" "}
                  <span className="font-normal">({tCommon("optional")})</span>
                </label>
                <Input
                  id="daily-opening-bonus"
                  value={bonus}
                  onChange={(event) => setBonus(event.target.value)}
                  placeholder={tOpening("bonusPlaceholder")}
                  disabled={locked}
                  maxLength={120}
                  autoComplete="off"
                  className="h-11"
                />
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button
                  type="submit"
                  variant="gradient"
                  size="lg"
                  className="sm:flex-1"
                  disabled={locked || !answer.trim()}
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  {submitting ? tGame("submitting") : tGame("submit")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => void requestHint()}
                  disabled={locked || requestingHint || stageExhausted}
                >
                  {requestingHint ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Lightbulb className="size-4" />
                  )}
                  {stageExhausted
                    ? tOpening("stageMax")
                    : tOpening("openNext", { seconds: nextStageSec })}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{tOpening("description")}</p>
            </form>
          ) : null}

          {triviaRound && submitting ? (
            <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> {tGame("checking")}
            </p>
          ) : null}
        </div>
      )}

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </section>
  );
}
