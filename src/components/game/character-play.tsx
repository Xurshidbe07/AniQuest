"use client";

import * as React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  Loader2,
  LogOut,
  RotateCcw,
  Send,
  SkipForward,
  Star,
  TimerOff,
  XCircle,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AutocompleteInput } from "@/components/game/autocomplete-input";
import { RoundTimer } from "@/components/game/round-timer";
import { ReportButton } from "@/components/game/report-dialog";
import { GameSetup } from "@/components/game/game-setup";
import { GameResults } from "@/components/game/game-results";
import { addGuestResult } from "@/lib/client/guest-storage";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import { useAlignOnChange } from "@/lib/client/use-align-on-change";
import { difficultyMultiplier } from "@/lib/game/scoring";
import {
  ROUND_TIME_LIMIT_SEC,
  type AnswerResponse,
  type CharacterHint,
  type GameSummary,
  type HintResponse,
  type PublicCharacterRound,
  type PublicRound,
  type PublicSessionState,
  type RoundResult,
  type StartGameResponse,
} from "@/lib/game/types";
import { cn } from "@/lib/utils";

type Feedback =
  | { type: "retry"; result: RoundResult }
  | {
      type: "finished";
      result: RoundResult;
      nextRound: PublicCharacterRound | null;
      summary?: GameSummary;
    };

function asCharacterRound(round: PublicRound | null | undefined): PublicCharacterRound | null {
  return round && round.kind === "character" ? round : null;
}

export function CharacterPlay({ loggedIn }: { loggedIn: boolean }) {
  const t = useTranslations("play.game");
  const tCharacter = useTranslations("play.character");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const router = useRouter();

  const [phase, setPhase] = React.useState<"setup" | "playing" | "results">("setup");
  const [session, setSession] = React.useState<PublicSessionState | null>(null);
  const [round, setRound] = React.useState<PublicCharacterRound | null>(null);
  const [imageUrl, setImageUrl] = React.useState("");
  const [loadedUrl, setLoadedUrl] = React.useState<string | null>(null);
  const [revealLevel, setRevealLevel] = React.useState(1);
  const [hints, setHints] = React.useState<CharacterHint[]>([]);
  const [hintsUsed, setHintsUsed] = React.useState(0);
  const [answer, setAnswer] = React.useState("");
  const [feedback, setFeedback] = React.useState<Feedback | null>(null);
  const [locked, setLocked] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [requestingHint, setRequestingHint] = React.useState(false);
  const [finishing, setFinishing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState<GameSummary | null>(null);

  const panelRef = useAlignOnChange<HTMLElement>(
    phase === "playing" && round ? `${session?.id}:${round.roundNo}` : null,
  );
  const inFlightRef = React.useRef(false);
  const savedGuestSessionsRef = React.useRef<Set<string>>(new Set());
  const advanceRef = React.useRef<() => void>(() => {});

  /* ────────────────────────── Round lifecycle ────────────────────────── */

  function startRound(nextSession: PublicSessionState, nextRound: PublicCharacterRound) {
    setSession(nextSession);
    setRound(nextRound);
    setImageUrl(nextRound.imageUrl);
    setLoadedUrl(null);
    setRevealLevel(nextRound.revealLevel);
    setHints([]);
    setHintsUsed(0);
    setAnswer("");
    setFeedback(null);
    setLocked(false);
    setSubmitting(false);
    setRequestingHint(false);
    setError(null);
    setPhase("playing");
  }

  function handleStarted(data: StartGameResponse) {
    const first = asCharacterRound(data.round);
    if (!first) {
      setError(tErrors("generic"));
      return;
    }
    startRound(data.session, first);
  }

  function showResults(nextSummary: GameSummary) {
    setSummary(nextSummary);
    setPhase("results");
    setRound(null);
    setFeedback(null);
    setError(null);
    setLocked(true);
    setSubmitting(false);
    setRequestingHint(false);
    setFinishing(false);

    if (!loggedIn && !savedGuestSessionsRef.current.has(nextSummary.sessionId)) {
      savedGuestSessionsRef.current.add(nextSummary.sessionId);
      addGuestResult({
        sessionId: nextSummary.sessionId,
        mode: nextSummary.mode,
        difficulty: nextSummary.difficulty,
        score: nextSummary.score,
        correctCount: nextSummary.correctCount,
        totalRounds: nextSummary.totalRounds,
        xpEarned: nextSummary.xpEarned,
        finishedAt: new Date().toISOString(),
        rounds: nextSummary.rounds.map((item) => ({
          kind: item.kind,
          isCorrect: item.isCorrect,
        })),
      });
    }
    window.scrollTo({ top: 0 });
  }

  function resetToSetup() {
    window.scrollTo({ top: 0 });
    setPhase("setup");
    setSummary(null);
    setSession(null);
    setRound(null);
    setFeedback(null);
    setError(null);
    setHints([]);
    setHintsUsed(0);
    setAnswer("");
    setLocked(false);
  }

  /* ────────────────────────── Answer flow ────────────────────────── */

  async function submitAnswer(raw: string, allowEmpty = false, skip = false) {
    if (!round || !session || inFlightRef.current) return;
    const clean = raw.trim();
    if (!clean && !allowEmpty && !skip) return;

    inFlightRef.current = true;
    setLocked(true);
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/games/${session.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roundNo: round.roundNo,
          answer: clean,
          ...(skip ? { skip: true } : {}),
        }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        setLocked(false);
        return;
      }

      const payload = data as AnswerResponse;
      setSession(payload.session);

      const result = payload.result;
      if (result.imageUrl) setImageUrl(result.imageUrl);
      if (result.revealLevel) setRevealLevel(result.revealLevel);

      if (!result.finishedRound) {
        // Noto‘g‘ri urinish: raund davom etadi, rasm yanada oydinlashadi.
        setFeedback({ type: "retry", result });
        setAnswer("");
        setLocked(false);
        return;
      }

      setFeedback({
        type: "finished",
        result,
        nextRound: asCharacterRound(payload.nextRound),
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
      if (nextSummary) showResults(nextSummary);
      else setFinishing(false);
    } catch {
      setError(tErrors("network"));
      setFinishing(false);
    }
  }

  function advance() {
    if (!feedback || feedback.type !== "finished" || finishing) return;
    if (feedback.nextRound && session) {
      startRound(session, feedback.nextRound);
      return;
    }
    if (feedback.summary) {
      showResults(feedback.summary);
      return;
    }
    void finalizeFromServer();
  }

  React.useEffect(() => {
    advanceRef.current = advance;
  });

  // Natija ekranida Enter — keyingi raund / yakunlash.
  React.useEffect(() => {
    if (phase !== "playing" || !feedback || feedback.type !== "finished") return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Enter" || event.repeat) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA") return;
      event.preventDefault();
      advanceRef.current();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, feedback]);

  /* ────────────────────────── Hint flow ────────────────────────── */

  async function requestHint() {
    if (!round || !session || locked || requestingHint || hintsUsed >= round.maxHints) return;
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
      if (payload.imageUrl) setImageUrl(payload.imageUrl);
      if (typeof payload.revealLevel === "number") setRevealLevel(payload.revealLevel);
      const hint = payload.hint;
      if (hint) {
        setHints((previous) =>
          [...previous.filter((item) => item.index !== hint.index), hint].sort(
            (a, b) => a.index - b.index,
          ),
        );
      }
    } catch {
      setError(tErrors("network"));
    } finally {
      setRequestingHint(false);
    }
  }

  /* ────────────────────────── Navigation ────────────────────────── */

  function handleLeave() {
    if (window.confirm(t("leaveConfirm"))) {
      router.push("/");
    }
  }

  /* ────────────────────────── Render ────────────────────────── */

  if (phase === "results" && summary) {
    return <GameResults summary={summary} loggedIn={loggedIn} onPlayAgain={resetToSetup} />;
  }

  if (phase === "setup" || !round || !session) {
    return (
      <GameSetup
        mode="character"
        loggedIn={loggedIn}
        timeLimitSec={ROUND_TIME_LIMIT_SEC.character}
        onStarted={handleStarted}
      />
    );
  }

  const finished = feedback?.type === "finished" ? feedback : null;
  const retry = feedback?.type === "retry" ? feedback : null;
  const imageLoaded = loadedUrl === imageUrl;
  const explanation = finished?.result.explanation ?? finished?.result.animeTitle ?? null;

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

  const hintsExhausted = hintsUsed >= round.maxHints;

  return (
    <section
      ref={panelRef}
      className="mx-auto max-w-5xl scroll-mt-[65px] px-4 py-4 pb-14 sm:px-6 sm:py-6 lg:px-8"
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
          <LogOut className="size-4" /> {t("leave")}
        </Button>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Badge variant="outline" className="font-mono">
            {tCommon("roundOf", { current: round.roundNo, total: session.totalRounds })}
          </Badge>
          <Badge variant="brand" className="font-mono">
            <Star className="size-3 fill-current" />
            {t("score")}: {session.score}
          </Badge>
        </div>
      </div>

      {/* Jarayon chizig‘i */}
      <div
        role="progressbar"
        aria-label={t("progress")}
        aria-valuemin={1}
        aria-valuemax={session.totalRounds}
        aria-valuenow={round.roundNo}
        className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-crimson-deep to-brand-teal-deep transition-[width] duration-500"
          style={{ width: `${Math.min(100, (round.roundNo / session.totalRounds) * 100)}%` }}
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-8">
        {/* Rasm */}
        <div className="mx-auto w-full max-w-[17rem] sm:max-w-sm">
          <div className="ring-gradient card-glow relative overflow-hidden rounded-3xl bg-slate-950">
            <div className="relative aspect-[4/5] w-full overflow-hidden">
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-950"
              />
              <Image
                key={imageUrl}
                src={imageUrl}
                alt={tCharacter("imageAlt")}
                fill
                unoptimized
                priority
                draggable={false}
                sizes="(max-width: 640px) 90vw, 384px"
                onLoad={() => setLoadedUrl(imageUrl)}
                className={cn(
                  "object-cover transition-opacity duration-500 select-none",
                  imageLoaded ? "opacity-100" : "opacity-0",
                )}
              />
              {!imageLoaded ? (
                <div aria-hidden className="shimmer absolute inset-0 bg-slate-900/80" />
              ) : null}

              {/* Pastki yorliq */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pt-12 pb-3 text-[11px] font-medium text-white/90">
                {revealLevel < 4 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="size-3.5 text-brand-teal" />
                    {tCharacter("revealNote", { level: revealLevel })}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald-400" />
                    {finished?.result.correct
                      ? t("correctTitle")
                      : finished?.result.timedOut
                        ? t("timeUpTitle")
                        : t("wrongTitle")}
                  </span>
                )}
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono backdrop-blur">
                  ×{difficultyMultiplier(session.difficulty)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Boshqaruv paneli */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card/90 p-4 shadow-sm">
            <RoundTimer
              key={`${round.roundNo}-${round.servedAt}`}
              servedAt={round.servedAt}
              deadlineAt={round.deadlineAt}
              timeLimitSec={round.timeLimitSec}
              paused={locked || Boolean(finished)}
              onExpire={() => void submitAnswer("", true)}
            />
          </div>

          {finished ? (
            /* ── Raund natijasi ── */
            <div
              role="status"
              aria-live="polite"
              className={cn(
                "animate-pop-in rounded-2xl border p-4 sm:p-5",
                finished.result.correct
                  ? "border-emerald-500/30 bg-emerald-500/10"
                  : "border-destructive/30 bg-destructive/10",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-2xl",
                    finished.result.correct
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "bg-destructive/15 text-destructive",
                  )}
                >
                  {finished.result.correct ? (
                    <CheckCircle2 className="size-5" />
                  ) : finished.result.timedOut ? (
                    <TimerOff className="size-5" />
                  ) : (
                    <XCircle className="size-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold">
                      {finished.result.correct
                        ? t("correctTitle")
                        : finished.result.timedOut
                          ? t("timeUpTitle")
                          : t("wrongTitle")}
                    </h3>
                    {finished.result.correct ? (
                      <Badge variant="success" className="text-xs tabular-nums">
                        +{finished.result.score} {tCommon("points")}
                      </Badge>
                    ) : null}
                  </div>

                  <p className="mt-1.5 text-sm font-semibold">
                    {t("correctAnswer", { answer: finished.result.correctAnswer ?? "—" })}
                  </p>

                  {explanation ? (
                    <p className="pretty mt-1 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-medium">{t("explanation")}:</span> {explanation}
                    </p>
                  ) : null}

                  {finished.result.suspicious ? (
                    <p className="mt-1 text-xs text-muted-foreground">{t("suspicious")}</p>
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
                      {finishing ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : null}
                      {finished.nextRound ? t("nextRound") : t("finish")}
                      {!finishing ? <ArrowRight className="size-4" /> : null}
                    </Button>
                    {finished.nextRound ? (
                      <span className="text-xs text-muted-foreground">
                        {tCommon("roundOf", {
                          current: finished.nextRound.roundNo,
                          total: session.totalRounds,
                        })}
                      </span>
                    ) : null}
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
            /* ── Javob kiritish ── */
            <>
              {retry ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="animate-pop-in flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
                >
                  <RotateCcw className="mt-0.5 size-4 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">{t("wrongRetry")}</p>
                    {typeof retry.result.attemptsLeft === "number" ? (
                      <p className="text-xs opacity-90">
                        {t("attempts", { count: retry.result.attemptsLeft })}
                      </p>
                    ) : null}
                    {retry.result.suspicious ? (
                      <p className="text-xs opacity-80">{t("suspicious")}</p>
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
                  id="character-answer"
                  value={answer}
                  onChange={setAnswer}
                  endpoint="characters"
                  placeholder={tCharacter("guessPlaceholder")}
                  ariaLabel={t("answerLabel")}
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
                    {submitting ? t("submitting") : t("submit")}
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
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    onClick={() => void submitAnswer("", true, true)}
                    disabled={locked || submitting}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <SkipForward className="size-4" />
                    {t("skip")}
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Lightbulb className="size-3.5" />
                    {tCharacter("hintsLeft", { used: hintsUsed, max: round.maxHints })}
                  </span>
                  <span className="pointer-coarse:hidden">{t("keyboardCharacter")}</span>
                </div>
              </form>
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
        </div>
      </div>
    </section>
  );
}
