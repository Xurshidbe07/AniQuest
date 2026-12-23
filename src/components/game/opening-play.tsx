"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  LogOut,
  Music,
  Send,
  Star,
  TimerOff,
  XCircle,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AutocompleteInput } from "@/components/game/autocomplete-input";
import { AudioSnippetPlayer } from "@/components/game/audio-snippet-player";
import { RoundTimer } from "@/components/game/round-timer";
import { ReportButton } from "@/components/game/report-dialog";
import { GameSetup } from "@/components/game/game-setup";
import { GameResults } from "@/components/game/game-results";
import { addGuestResult } from "@/lib/client/guest-storage";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import { useAlignOnChange } from "@/lib/client/use-align-on-change";
import { difficultyMultiplier } from "@/lib/game/scoring";
import {
  OPENING_STAGES,
  ROUND_TIME_LIMIT_SEC,
  type AnswerResponse,
  type GameSummary,
  type HintResponse,
  type PublicOpeningRound,
  type PublicRound,
  type PublicSessionState,
  type RoundResult,
  type StartGameResponse,
} from "@/lib/game/types";
import { cn } from "@/lib/utils";

type Feedback = {
  result: RoundResult;
  nextRound: PublicOpeningRound | null;
  summary?: GameSummary;
};

function asOpeningRound(round: PublicRound | null | undefined): PublicOpeningRound | null {
  return round && round.kind === "opening" ? round : null;
}

export function OpeningPlay({ loggedIn, maxRounds }: { loggedIn: boolean; maxRounds?: number }) {
  const t = useTranslations("play.game");
  const tOpening = useTranslations("play.opening");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const router = useRouter();

  const [phase, setPhase] = React.useState<"setup" | "playing" | "results">("setup");
  const [session, setSession] = React.useState<PublicSessionState | null>(null);
  const [round, setRound] = React.useState<PublicOpeningRound | null>(null);
  const [audioUrl, setAudioUrl] = React.useState("");
  const [stageSec, setStageSec] = React.useState(3);
  const [stageNo, setStageNo] = React.useState(0);
  const [answer, setAnswer] = React.useState("");
  const [bonus, setBonus] = React.useState("");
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

  function startRound(nextSession: PublicSessionState, nextRound: PublicOpeningRound) {
    setSession(nextSession);
    setRound(nextRound);
    setAudioUrl(nextRound.audioUrl);
    setStageSec(nextRound.stageSec);
    setStageNo(nextRound.stageNo);
    setAnswer("");
    setBonus("");
    setFeedback(null);
    setLocked(false);
    setSubmitting(false);
    setRequestingHint(false);
    setFinishing(false);
    setError(null);
    setPhase("playing");
  }

  function handleStarted(data: StartGameResponse) {
    const first = asOpeningRound(data.round);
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
    setAnswer("");
    setBonus("");
    setLocked(false);
  }

  async function submitAnswer(raw: string, allowEmpty = false) {
    if (!round || !session || inFlightRef.current || feedback) return;
    const clean = raw.trim();
    if (!clean && !allowEmpty) return;

    inFlightRef.current = true;
    setLocked(true);
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${session.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundNo: round.roundNo, answer: clean, bonus: bonus.trim() || undefined }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        setLocked(false);
        return;
      }
      const payload = data as AnswerResponse;
      setSession(payload.session);
      setFeedback({
        result: payload.result,
        nextRound: asOpeningRound(payload.nextRound),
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

  async function requestHint() {
    if (!round || !session || locked || requestingHint || feedback || stageNo >= round.maxStageNo) return;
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
      const hint = (data as { hint?: HintResponse }).hint;
      if (!hint) return;
      if (hint.audioUrl) setAudioUrl(hint.audioUrl);
      if (typeof hint.stageSec === "number") setStageSec(hint.stageSec);
      if (typeof hint.revealLevel === "number") setStageNo(hint.revealLevel);
    } catch {
      setError(tErrors("network"));
    } finally {
      setRequestingHint(false);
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
    if (!feedback || finishing) return;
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

  advanceRef.current = advance;

  React.useEffect(() => {
    if (phase !== "playing" || !feedback) return;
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

  function handleLeave() {
    if (window.confirm(t("leaveConfirm"))) {
      router.push("/");
    }
  }

  if (phase === "results" && summary) {
    return <GameResults summary={summary} loggedIn={loggedIn} onPlayAgain={resetToSetup} />;
  }

  if (phase === "setup" || !round || !session) {
    return (
      <GameSetup
        mode="opening"
        loggedIn={loggedIn}
        timeLimitSec={ROUND_TIME_LIMIT_SEC.opening}
        maxRounds={maxRounds}
        onStarted={handleStarted}
      />
    );
  }

  const nextStageIndex = Math.min(stageNo + 1, OPENING_STAGES.length - 1);
  const nextStageSec = OPENING_STAGES[nextStageIndex] ?? 15;
  const hintsExhausted = stageNo >= round.maxStageNo;
  const result = feedback?.result ?? null;

  return (
    <section
      ref={panelRef}
      className="mx-auto w-full max-w-3xl scroll-mt-[65px] px-4 py-4 pb-14 sm:px-6 sm:py-6 lg:px-8"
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

      <div className="mb-4 rounded-2xl border border-border bg-card/90 p-4 shadow-sm">
        <RoundTimer
          key={`${round.roundNo}-${round.servedAt}`}
          servedAt={round.servedAt}
          deadlineAt={round.deadlineAt}
          timeLimitSec={round.timeLimitSec}
          paused={locked || Boolean(feedback)}
          onExpire={() => void submitAnswer("", true)}
        />
      </div>

      {/* Opening kartasi */}
      <div className="ring-gradient card-glow relative mb-4 overflow-hidden rounded-3xl">
        <div className="relative space-y-4 rounded-[calc(1.5rem-1.5px)] bg-card/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary" className="gap-1.5 font-medium">
              <Music className="size-3.5 text-brand-teal" /> {tOpening("title")}
            </Badge>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{tOpening("stageProgress", { current: stageNo + 1, total: round.maxStageNo + 1 })}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 font-mono font-semibold">
                ×{difficultyMultiplier(session.difficulty)}
              </span>
            </div>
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

      {result ? (
        /* ── Raund natijasi ── */
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "animate-pop-in rounded-2xl border p-4 sm:p-5",
            result.correct
              ? "border-emerald-500/30 bg-emerald-500/10"
              : "border-destructive/30 bg-destructive/10",
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-2xl",
                result.correct
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  : "bg-destructive/15 text-destructive",
              )}
            >
              {result.correct ? (
                <CheckCircle2 className="size-5" />
              ) : result.timedOut ? (
                <TimerOff className="size-5" />
              ) : (
                <XCircle className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">
                  {result.correct
                    ? t("correctTitle")
                    : result.timedOut
                      ? t("timeUpTitle")
                      : t("wrongTitle")}
                </h3>
                {result.correct ? (
                  <Badge variant="success" className="text-xs tabular-nums">
                    +{result.score} {tCommon("points")}
                  </Badge>
                ) : null}
              </div>

              <p className="mt-1.5 text-sm font-semibold">
                {t("correctAnswer", { answer: result.correctAnswer ?? "—" })}
              </p>

              {result.songTitle ? (
                <dl className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                  <div className="flex gap-1.5">
                    <dt className="font-medium text-foreground">{tOpening("songLabel")}:</dt>
                    <dd>{result.songTitle}</dd>
                  </div>
                  {result.artist ? (
                    <div className="flex gap-1.5">
                      <dt className="font-medium text-foreground">{tOpening("artistLabel")}:</dt>
                      <dd>{result.artist}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}

              {result.bonusCorrect !== null && result.bonusCorrect !== undefined ? (
                <p
                  className={cn(
                    "mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                    result.bonusCorrect
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {result.bonusCorrect ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                  {tOpening("bonusLabel")}: {result.bonusCorrect ? tCommon("correct") : tCommon("wrong")}
                </p>
              ) : null}

              {result.explanation ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {tOpening("songCredit", { source: result.explanation })}
                </p>
              ) : null}

              {result.suspicious ? (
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
                  {finishing ? <Loader2 className="size-4 animate-spin" /> : null}
                  {feedback?.nextRound ? t("nextRound") : t("finish")}
                  {!finishing ? <ArrowRight className="size-4" /> : null}
                </Button>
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
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!locked && answer.trim()) void submitAnswer(answer);
          }}
          className="space-y-3 rounded-2xl border border-border bg-card/90 p-4 shadow-sm"
        >
          <AutocompleteInput
            key={round.roundNo}
            id="opening-answer"
            value={answer}
            onChange={setAnswer}
            endpoint="anime"
            placeholder={tOpening("answerPlaceholder")}
            ariaLabel={t("answerLabel")}
            disabled={locked}
            autoFocus
          />

          <div className="space-y-1.5">
            <label htmlFor="opening-bonus" className="text-xs font-medium text-muted-foreground">
              {tOpening("bonusLabel")} <span className="font-normal">({tCommon("optional")})</span>
            </label>
            <Input
              id="opening-bonus"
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
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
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
              {hintsExhausted
                ? tOpening("stageMax")
                : tOpening("openNext", { seconds: nextStageSec })}
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">{tOpening("description")}</p>
        </form>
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
