"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Film,
  Loader2,
  LogOut,
  SkipForward,
  Star,
  TimerOff,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  type GameSummary,
  type PublicRound,
  type PublicSessionState,
  type PublicTriviaRound,
  type RoundResult,
  type StartGameResponse,
} from "@/lib/game/types";
import { cn } from "@/lib/utils";

type FinishedFeedback = {
  result: RoundResult;
  nextRound: PublicTriviaRound | null;
  summary?: GameSummary;
};

const CATEGORY_KEYS = ["general", "characters", "studios", "music", "plot", "classics"] as const;
type CategoryKey = (typeof CATEGORY_KEYS)[number];

function asTriviaRound(round: PublicRound | null | undefined): PublicTriviaRound | null {
  return round && round.kind === "trivia" ? round : null;
}

export function TriviaPlay({ loggedIn }: { loggedIn: boolean }) {
  const t = useTranslations("play.game");
  const tTrivia = useTranslations("play.trivia");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const router = useRouter();

  const [phase, setPhase] = React.useState<"setup" | "playing" | "results">("setup");
  const [session, setSession] = React.useState<PublicSessionState | null>(null);
  const [round, setRound] = React.useState<PublicTriviaRound | null>(null);
  const [selectedOptionId, setSelectedOptionId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<FinishedFeedback | null>(null);
  const [locked, setLocked] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [finishing, setFinishing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState<GameSummary | null>(null);

  const panelRef = useAlignOnChange<HTMLElement>(
    phase === "playing" && round ? `${session?.id}:${round.roundNo}` : null,
  );
  const inFlightRef = React.useRef(false);
  const savedGuestSessionsRef = React.useRef<Set<string>>(new Set());
  const advanceRef = React.useRef<() => void>(() => {});
  const keyHandlerRef = React.useRef<(event: KeyboardEvent) => void>(() => {});

  /* ────────────────────────── Round lifecycle ────────────────────────── */

  function startRound(nextSession: PublicSessionState, nextRound: PublicTriviaRound) {
    setSession(nextSession);
    setRound(nextRound);
    setSelectedOptionId(null);
    setFeedback(null);
    setLocked(false);
    setSubmitting(false);
    setFinishing(false);
    setError(null);
    setPhase("playing");
  }

  function handleStarted(data: StartGameResponse) {
    const first = asTriviaRound(data.round);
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
    setSelectedOptionId(null);
    setFeedback(null);
    setError(null);
    setLocked(false);
    setSubmitting(false);
  }

  /* ────────────────────────── Answer flow ────────────────────────── */

  async function submitOption(optionId: string | null, skip = false) {
    if (!round || !session || inFlightRef.current || feedback) return;
    inFlightRef.current = true;
    setSelectedOptionId(optionId);
    setLocked(true);
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/games/${session.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roundNo: round.roundNo,
          answer: optionId ?? "",
          ...(skip ? { skip: true } : {}),
        }),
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
        nextRound: asTriviaRound(payload.nextRound),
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

  // Klaviatura: 1–4 — variant tanlash; natijadan keyin Enter — keyingi savol.
  keyHandlerRef.current = (event: KeyboardEvent) => {
    if (phase !== "playing" || !round) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    const typing =
      tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable === true;
    if (typing) return;

    if (feedback) {
      if (event.key !== "Enter" || event.repeat) return;
      // Fokus tugmada bo‘lsa, native click ishlaydi — dublikat bo‘lmasin.
      if (tag === "BUTTON" || tag === "A") return;
      event.preventDefault();
      advanceRef.current();
      return;
    }

    if (locked || submitting) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    let index = -1;
    if (event.key >= "1" && event.key <= "4") {
      index = Number(event.key) - 1;
    } else {
      const match = /^(?:Digit|Numpad)([1-4])$/.exec(event.code);
      if (match?.[1]) index = Number(match[1]) - 1;
    }
    if (index < 0) return;
    const option = round.options[index];
    if (!option) return;
    event.preventDefault();
    void submitOption(option.id);
  };

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      keyHandlerRef.current(event);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* ────────────────────────── Navigation ────────────────────────── */

  function handleLeave() {
    if (window.confirm(t("leaveConfirm"))) {
      router.push("/");
    }
  }

  function categoryLabel(category: string): string {
    const key: CategoryKey = (CATEGORY_KEYS as readonly string[]).includes(category)
      ? (category as CategoryKey)
      : "general";
    return tTrivia(`categories.${key}`);
  }

  /* ────────────────────────── Render ────────────────────────── */

  if (phase === "results" && summary) {
    return <GameResults summary={summary} loggedIn={loggedIn} onPlayAgain={resetToSetup} />;
  }

  if (phase === "setup" || !round || !session) {
    return (
      <GameSetup
        mode="trivia"
        loggedIn={loggedIn}
        timeLimitSec={ROUND_TIME_LIMIT_SEC.trivia}
        animePicker
        onStarted={handleStarted}
      />
    );
  }

  const correctOptionId = feedback?.result.correctOptionId ?? null;
  const answeredWrong =
    Boolean(feedback) && selectedOptionId !== null && selectedOptionId !== correctOptionId;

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
          {session.animeTitle ? (
            <Badge
              variant="outline"
              className="max-w-[220px] gap-1 font-medium"
              title={session.animeTitle}
            >
              <Film className="size-3 shrink-0" />
              <span className="truncate">{session.animeTitle}</span>
            </Badge>
          ) : null}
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

      {/* Taymer */}
      <div className="mb-4 rounded-2xl border border-border bg-card/90 p-4 shadow-sm">
        <RoundTimer
          key={`${round.roundNo}-${round.servedAt}`}
          servedAt={round.servedAt}
          deadlineAt={round.deadlineAt}
          timeLimitSec={round.timeLimitSec}
          paused={locked || Boolean(feedback)}
          onExpire={() => void submitOption(null)}
        />
      </div>

      {/* Savol kartasi */}
      <div className="ring-gradient card-glow relative mb-4 overflow-hidden rounded-3xl">
        <div className="relative space-y-3 rounded-[calc(1.5rem-1.5px)] bg-card/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary" className="font-medium">
              {categoryLabel(round.category)}
            </Badge>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{tTrivia("question", { current: round.roundNo })}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 font-mono font-semibold">
                ×{difficultyMultiplier(round.difficulty)}
              </span>
            </div>
          </div>

          <h2 className="pretty font-display text-xl leading-snug font-bold text-balance sm:text-2xl">
            {round.question}
          </h2>

          <p className="text-xs text-muted-foreground">{tTrivia("selectAnswer")}</p>
        </div>
      </div>

      {/* Variantlar */}
      <div
        role="group"
        aria-label={tTrivia("selectAnswer")}
        className="grid gap-2.5 sm:grid-cols-2"
      >
        {round.options.map((option, index) => {
          const isCorrectOption = Boolean(feedback) && option.id === correctOptionId;
          const isChosen = selectedOptionId === option.id;
          const isWrongChosen = Boolean(feedback) && isChosen && !isCorrectOption;
          return (
            <button
              key={option.id}
              type="button"
              disabled={locked || Boolean(feedback)}
              aria-pressed={isChosen}
              onClick={() => void submitOption(option.id)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-base",
                !feedback &&
                  "border-border bg-card/90 hover:-translate-y-0.5 hover:border-brand-teal/50 hover:bg-brand-teal/5 hover:shadow-md active:translate-y-0 disabled:pointer-events-none disabled:opacity-70",
                isCorrectOption &&
                  "animate-pop-in border-emerald-500/60 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100",
                isWrongChosen &&
                  "animate-pop-in border-destructive/60 bg-destructive/10 text-destructive",
                feedback && !isCorrectOption && !isWrongChosen && "border-border/60 bg-muted/40 opacity-60",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors",
                  !feedback && "bg-muted text-muted-foreground group-hover:bg-brand-teal/15 group-hover:text-brand-teal",
                  isCorrectOption && "bg-emerald-500 text-white",
                  isWrongChosen && "bg-destructive text-white",
                  feedback && !isCorrectOption && !isWrongChosen && "bg-muted text-muted-foreground",
                )}
              >
                {isCorrectOption ? (
                  <Check className="size-4" />
                ) : isWrongChosen ? (
                  <X className="size-4" />
                ) : (
                  index + 1
                )}
              </span>
              <span className="pretty min-w-0 flex-1">{option.text}</span>
            </button>
          );
        })}
      </div>

      {/* O‘tkazib yuborish tugmasi */}
      {!feedback ? (
        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void submitOption(null, true)}
            disabled={locked || submitting}
            className="text-muted-foreground hover:text-foreground"
          >
            <SkipForward className="size-4" />
            {t("skip")}
          </Button>
        </div>
      ) : null}

      {/* Natija bloki */}
      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "animate-pop-in mt-4 rounded-2xl border p-4 sm:p-5",
            feedback.result.correct
              ? "border-emerald-500/30 bg-emerald-500/10"
              : "border-destructive/30 bg-destructive/10",
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-2xl",
                feedback.result.correct
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  : "bg-destructive/15 text-destructive",
              )}
            >
              {feedback.result.correct ? (
                <CheckCircle2 className="size-5" />
              ) : feedback.result.timedOut ? (
                <TimerOff className="size-5" />
              ) : (
                <XCircle className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">
                  {feedback.result.correct
                    ? t("correctTitle")
                    : feedback.result.timedOut
                      ? t("timeUpTitle")
                      : t("wrongTitle")}
                </h3>
                {feedback.result.correct ? (
                  <Badge variant="success" className="text-xs tabular-nums">
                    +{feedback.result.score} {tCommon("points")}
                  </Badge>
                ) : null}
              </div>

              {!feedback.result.correct && answeredWrong ? (
                <p className="mt-1.5 text-sm">
                  <span className="text-muted-foreground">{t("answerLabel")}: </span>
                  <span className="font-semibold line-through decoration-destructive/60">
                    {round.options.find((option) => option.id === selectedOptionId)?.text ?? "—"}
                  </span>
                </p>
              ) : null}

              <p className="mt-1.5 text-sm font-semibold">
                {t("correctAnswer", { answer: feedback.result.correctAnswer ?? "—" })}
              </p>

              {feedback.result.explanation ? (
                <p className="pretty mt-1 text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium">{t("explanation")}:</span>{" "}
                  {feedback.result.explanation}
                </p>
              ) : null}

              {feedback.result.suspicious ? (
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
                  {feedback.nextRound ? tTrivia("nextQuestion") : tTrivia("finish")}
                  {!finishing ? <ArrowRight className="size-4" /> : null}
                </Button>
                <span className="text-xs text-muted-foreground pointer-coarse:hidden">{t("keyboardTrivia")}</span>
                <ReportButton
                  targetId={`${session.id}:${round.roundNo}`}
                  compact
                  className="ml-auto"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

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
