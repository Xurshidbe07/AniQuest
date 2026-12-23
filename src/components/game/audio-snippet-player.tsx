"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Opening parchasi pleyeri. Parcha `stageSec` soniyadan keyin avtomatik to‘xtaydi,
 * shuning uchun to‘liq qo‘shiq hech qachon ochilmaydi. Brauzer avtomatik ijroni
 * bloklasa, foydalanuvchiga aniq tugma ko‘rsatiladi.
 */
export function AudioSnippetPlayer({
  src,
  stageSec,
  disabled = false,
  onError,
}: {
  src: string;
  stageSec: number;
  disabled?: boolean;
  onError?: () => void;
}) {
  const t = useTranslations("play.opening");
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [current, setCurrent] = React.useState(0);
  const [blocked, setBlocked] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const limit = Math.max(1, stageSec);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setCurrent(0);
    setPlaying(false);
    setBlocked(false);
    setFailed(false);
    if (disabled) return;

    let cancelled = false;
    const attempt = audio.play();
    if (attempt) {
      attempt
        .then(() => {
          if (!cancelled) setPlaying(true);
        })
        .catch(() => {
          if (!cancelled) setBlocked(true);
        });
    }
    return () => {
      cancelled = true;
      audio.pause();
    };
  }, [src, disabled]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    function onTimeUpdate() {
      const value = audio?.currentTime ?? 0;
      setCurrent(value);
      if (audio && value >= limit) {
        audio.pause();
        audio.currentTime = 0;
        setPlaying(false);
        setCurrent(0);
      }
    }
    function onEnded() {
      setPlaying(false);
      setCurrent(0);
    }
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, [limit, src]);

  async function toggle() {
    const audio = audioRef.current;
    if (!audio || disabled) return;
    setBlocked(false);
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    if (audio.currentTime >= limit) audio.currentTime = 0;
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setBlocked(true);
    }
  }

  async function replay() {
    const audio = audioRef.current;
    if (!audio || disabled) return;
    setBlocked(false);
    audio.currentTime = 0;
    setCurrent(0);
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setBlocked(true);
    }
  }

  const percent = Math.min(100, Math.max(0, (current / limit) * 100));

  return (
    <div className="rounded-2xl border border-brand-teal/25 bg-gradient-to-br from-brand-teal/10 via-card to-brand-crimson/8 p-4">
      <audio
        ref={audioRef}
        src={src}
        preload="auto"
        onError={() => {
          setFailed(true);
          onError?.();
        }}
        className="hidden"
      />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={disabled || failed}
          aria-label={playing ? t("pause") : t("play")}
          className={cn(
            "relative flex size-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-teal-deep to-brand-crimson-deep text-white shadow-lg shadow-brand-teal/25 transition-transform outline-none hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95 disabled:pointer-events-none disabled:opacity-50",
            playing && "animate-pulse",
          )}
        >
          {playing ? <Pause className="size-6 fill-current" /> : <Play className="size-6 fill-current" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Volume2 className="size-3.5" /> {t("stage", { seconds: limit })}
            </span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {Math.min(limit, Math.floor(current))}s / {limit}s
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={t("stage", { seconds: limit })}
            aria-valuemin={0}
            aria-valuemax={limit}
            aria-valuenow={Math.min(limit, Math.floor(current))}
            className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-teal-deep to-brand-crimson-deep transition-[width] duration-150"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div aria-hidden className="flex h-4 items-end gap-0.5">
              {[0, 1, 2, 3, 4, 5, 6].map((index) => (
                <span
                  key={index}
                  className={cn(
                    "w-1 rounded-full bg-brand-teal/70",
                    playing ? "animate-equalizer" : "h-1",
                  )}
                  style={playing ? { animationDelay: `${index * 90}ms` } : undefined}
                />
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void replay()}
              disabled={disabled || failed}
              className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            >
              <RotateCcw className="size-3.5" /> {t("replay")}
            </Button>
          </div>
        </div>
      </div>

      {failed ? (
        <p role="alert" className="mt-3 flex items-start gap-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {t("audioNotConfigured")}
        </p>
      ) : blocked ? (
        <p role="status" className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {t("autoplayBlocked")}
        </p>
      ) : null}
    </div>
  );
}
