"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export function RoundTimer({
  servedAt,
  deadlineAt,
  timeLimitSec,
  paused,
  onExpire,
}: {
  /** Raund server tomonidan berilgan vaqt (soat farqini kompensatsiya qilish uchun). */
  servedAt?: string;
  deadlineAt: string;
  timeLimitSec: number;
  paused: boolean;
  onExpire: () => void;
}) {
  const t = useTranslations("play.game");
  const deadline = React.useMemo(() => new Date(deadlineAt).getTime(), [deadlineAt]);
  const skewRef = React.useRef(0);
  const [now, setNow] = React.useState(() => {
    const current = Date.now();
    if (!servedAt) return current;
    const served = new Date(servedAt).getTime();
    if (!Number.isFinite(served)) return current;
    const skew = current - served;
    return current - skew;
  });
  const firedRef = React.useRef(false);

  React.useEffect(() => {
    firedRef.current = false;
    const current = Date.now();
    const served = servedAt ? new Date(servedAt).getTime() : Number.NaN;
    skewRef.current = Number.isFinite(served) ? current - served : 0;
    setNow(current - skewRef.current);
    if (paused) return;
    const id = window.setInterval(() => setNow(Date.now() - skewRef.current), 200);
    return () => window.clearInterval(id);
  }, [deadlineAt, paused, servedAt]);

  React.useEffect(() => {
    if (paused || firedRef.current) return;
    if (now >= deadline) {
      firedRef.current = true;
      onExpire();
    }
  }, [now, deadline, paused, onExpire]);

  const totalMs = Math.max(1, timeLimitSec * 1000);
  const remainingMs = Math.max(0, deadline - now);
  const seconds = Math.ceil(remainingMs / 1000);
  const percent = paused ? 100 : Math.min(100, Math.max(0, (remainingMs / totalMs) * 100));
  const urgent = !paused && seconds <= 5;
  const warning = !paused && seconds <= 10;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Clock className="size-3.5" />
          {t("timeLeft")}
        </span>
        <span
          className={cn(
            "rounded-lg px-2 py-0.5 font-mono text-sm font-bold tabular-nums transition-colors",
            urgent
              ? "animate-pulse bg-destructive/15 text-destructive"
              : warning
                ? "bg-brand-amber/15 text-orange-600 dark:text-brand-amber"
                : "bg-muted text-foreground",
          )}
        >
          {String(seconds).padStart(2, "0")}s
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={t("timerAria", { seconds })}
        aria-valuemin={0}
        aria-valuemax={timeLimitSec}
        aria-valuenow={seconds}
        className="h-2 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-200 ease-linear",
            urgent
              ? "bg-destructive"
              : warning
                ? "bg-gradient-to-r from-brand-amber to-orange-500"
                : "bg-gradient-to-r from-brand-cyan via-brand-violet to-brand-pink",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
