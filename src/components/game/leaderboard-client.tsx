"use client";

import * as React from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Crown,
  Flame,
  Loader2,
  Medal,
  RefreshCw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import type {
  LeaderboardItem,
  LeaderboardResponse,
  LeaderboardScope,
} from "@/lib/leaderboard/types";
import { cn } from "@/lib/utils";

const SCOPES: LeaderboardScope[] = ["daily", "weekly", "all"];

const PODIUM_STYLES = [
  {
    // 1-o‘rin — `order` kengroq ekranda uni o‘rtaga qo‘yadi
    ring: "ring-amber-400/70",
    bg: "from-amber-400/25 via-amber-300/10 to-transparent",
    text: "text-amber-500",
    icon: Crown,
    height: "sm:order-2 sm:mt-0",
  },
  {
    // 2-o‘rin
    ring: "ring-slate-300/70",
    bg: "from-slate-300/25 via-slate-200/10 to-transparent",
    text: "text-slate-500 dark:text-slate-300",
    icon: Medal,
    height: "sm:order-1 sm:mt-6",
  },
  {
    // 3-o‘rin
    ring: "ring-orange-400/60",
    bg: "from-orange-400/25 via-orange-300/10 to-transparent",
    text: "text-orange-600 dark:text-orange-300",
    icon: Medal,
    height: "sm:order-3 sm:mt-10",
  },
] as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function Avatar({
  item,
  size = "md",
}: {
  item: Pick<LeaderboardItem, "name" | "image">;
  size?: "sm" | "md" | "lg";
}) {
  const dimension = size === "lg" ? "size-20 text-2xl" : size === "md" ? "size-11 text-sm" : "size-9 text-xs";
  if (item.image) {
    return (
      <span className={cn("relative shrink-0 overflow-hidden rounded-full bg-muted", dimension)}>
        <Image src={item.image} alt="" fill unoptimized sizes="80px" className="object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep font-display font-bold text-white",
        dimension,
      )}
    >
      {initials(item.name)}
    </span>
  );
}

export function LeaderboardClient({
  initialData,
  initialScope,
  loggedIn,
}: {
  initialData: LeaderboardResponse;
  initialScope: LeaderboardScope;
  loggedIn: boolean;
}) {
  const t = useTranslations("leaderboard");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const numberFormat = React.useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const [scope, setScope] = React.useState<LeaderboardScope>(initialScope);
  const [data, setData] = React.useState<LeaderboardResponse>(initialData);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const requestSeq = React.useRef(0);

  const load = React.useCallback(
    async (nextScope: LeaderboardScope, silent = false) => {
      const seq = ++requestSeq.current;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/leaderboard?scope=${nextScope}`, { cache: "no-store" });
        const payload = await readJsonSafe(response);
        if (!response.ok) {
          if (seq === requestSeq.current) setError(tErrors(parseApiError(payload).code));
          return;
        }
        if (seq === requestSeq.current) setData(payload as LeaderboardResponse);
      } catch {
        if (seq === requestSeq.current) setError(tErrors("network"));
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [tErrors],
  );

  function selectScope(nextScope: LeaderboardScope) {
    if (nextScope === scope && !error) return;
    setScope(nextScope);
    const url = `/${locale}/leaderboard?scope=${nextScope}`;
    window.history.replaceState(null, "", url);
    void load(nextScope);
  }

  const items = data.items;
  const top = items.slice(0, 3);
  const rest = items.slice(3);
  const meInList = items.some((item) => item.isMe);

  const scopeLabel: Record<LeaderboardScope, string> = {
    daily: t("daily"),
    weekly: t("weekly"),
    all: t("all"),
  };
  const periodLabel: Record<LeaderboardScope, string> = {
    daily: t("periodDaily"),
    weekly: t("periodWeekly"),
    all: t("periodAll"),
  };

  return (
    <div className="space-y-5">
      {/* Scope tanlash */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label={t("title")}
          className="inline-flex w-full rounded-2xl border border-border bg-surface/70 p-1 sm:w-auto"
        >
          {SCOPES.map((item) => {
            const active = item === scope;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectScope(item)}
                className={cn(
                  "flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none",
                  active
                    ? "bg-gradient-to-r from-brand-crimson-deep to-brand-teal-deep text-white shadow-md shadow-brand-crimson/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {scopeLabel[item]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground sm:justify-end">
          <span className="inline-flex items-center gap-1.5">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            {t("live")} · {periodLabel[scope]}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2.5"
            onClick={() => void load(scope, true)}
            disabled={loading}
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            {t("refresh")}
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span className="flex-1">{error}</span>
        </div>
      ) : null}

      {/* Podium */}
      {loading && items.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-border bg-card/80 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {tCommon("loading")}
        </div>
      ) : items.length === 0 ? (
        <div className="space-y-4 rounded-3xl border border-dashed border-border bg-card/70 px-5 py-12 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-teal/10 text-brand-teal">
            <Trophy className="size-7" />
          </span>
          <p className="pretty mx-auto max-w-md text-sm text-muted-foreground">{t("empty")}</p>
          <Button asChild variant="gradient">
            <Link href="/play/character">
              <Sparkles className="size-4" /> {t("playNow")}
            </Link>
          </Button>
        </div>
      ) : (
        <div className={cn("space-y-5 transition-opacity", loading && "opacity-60")}>
          {/* Top-3 */}
          <div
            className={cn(
              "grid gap-3 sm:items-end",
              // 3 tadan kam o‘yinchi bo‘lsa, podium chapga yopishib qolmasin.
              top.length === 1
                ? "sm:mx-auto sm:w-full sm:max-w-xs"
                : top.length === 2
                  ? "sm:mx-auto sm:w-full sm:max-w-xl sm:grid-cols-2"
                  : "sm:grid-cols-3",
            )}
          >
            {/* Telefonda o‘rin bo‘yicha (1-2-3), kengroq ekranda podium (2-1-3). */}
            {top.map((item) => {
              const style = PODIUM_STYLES[item.rank - 1] ?? PODIUM_STYLES[2];
              const Icon = style.icon;
              return (
                <div
                  key={item.userId}
                  className={cn(
                    "relative flex flex-col items-center gap-2 rounded-3xl border border-border bg-gradient-to-b p-4 text-center shadow-sm",
                    style.bg,
                    style.height,
                    item.isMe && "border-brand-crimson/60",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-3 left-3 flex size-8 items-center justify-center rounded-full bg-background/80 font-display text-sm font-extrabold ring-2",
                      style.ring,
                      style.text,
                    )}
                  >
                    {item.rank}
                  </span>
                  {item.rank === 1 ? (
                    <Crown
                      aria-hidden
                      className="absolute -top-3 left-1/2 size-7 -translate-x-1/2 text-amber-400 drop-shadow"
                    />
                  ) : null}
                  <span className={cn("rounded-full p-1 ring-2", style.ring)}>
                    <Avatar item={item} size="lg" />
                  </span>
                  <div className="min-w-0 w-full">
                    <p className="truncate font-display text-sm font-bold">
                      {item.name}
                      {item.isMe ? (
                        <span className="ml-1.5 rounded-full bg-brand-crimson/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand-crimson">
                          {t("you")}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Icon className={cn("size-3", style.text)} /> {tCommon("level")} {item.level}
                    </p>
                  </div>
                  <p className="font-display text-2xl font-extrabold tabular-nums">
                    {numberFormat.format(item.score)}
                    <span className="ml-1 text-[11px] font-medium text-muted-foreground">
                      {t("pointsSuffix")}
                    </span>
                  </p>
                </div>
              );
            })}
          </div>

          {/* Qolgan o‘yinchilar */}
          {rest.length > 0 ? (
            <div className="overflow-hidden rounded-3xl border border-border bg-card/90 shadow-sm">
              <div className="hidden grid-cols-[56px_minmax(0,1fr)_110px_120px] gap-3 border-b border-border/70 bg-surface/60 px-4 py-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:grid">
                <span>{t("rank")}</span>
                <span>{t("player")}</span>
                <span className="text-right">{tCommon("level")}</span>
                <span className="text-right">{t("score")}</span>
              </div>
              <ol>
                {rest.map((item) => (
                  <li
                    key={item.userId}
                    className={cn(
                      "grid grid-cols-[36px_minmax(0,1fr)] items-center gap-3 border-b border-border/50 px-4 py-3 last:border-b-0 sm:grid-cols-[56px_minmax(0,1fr)_110px_120px]",
                      item.isMe && "bg-brand-crimson/5",
                    )}
                  >
                    <span className="font-display text-base font-bold text-muted-foreground tabular-nums">
                      {item.rank}
                    </span>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar item={item} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {item.name}
                          {item.isMe ? (
                            <span className="ml-1.5 rounded-full bg-brand-crimson/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand-crimson">
                              {t("you")}
                            </span>
                          ) : null}
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-muted-foreground sm:hidden">
                          <Zap className="size-3 text-brand-teal" /> {tCommon("level")} {item.level} ·{" "}
                          {numberFormat.format(item.score)} {t("pointsSuffix")}
                        </p>
                      </div>
                    </div>
                    <span className="hidden items-center justify-end gap-1 text-sm text-muted-foreground sm:inline-flex">
                      <Zap className="size-3.5 text-brand-teal" /> {item.level}
                    </span>
                    <span className="hidden text-right font-display text-sm font-bold tabular-nums sm:block">
                      {numberFormat.format(item.score)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      )}

      {/* O‘z o‘rningiz */}
      {loggedIn && data.me && !meInList ? (
        <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-2xl border border-brand-crimson/40 bg-card/95 px-4 py-3 shadow-xl shadow-black/10 backdrop-blur">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep font-display text-sm font-extrabold text-white">
            #{data.me.rank}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t("yourRank")}</p>
            <p className="text-[11px] text-muted-foreground">
              {tCommon("level")} {data.me.level} · {data.total} {t("player").toLowerCase()}
            </p>
          </div>
          <p className="font-display text-lg font-extrabold tabular-nums">
            {numberFormat.format(data.me.score)}
            <span className="ml-1 text-[11px] font-medium text-muted-foreground">
              {t("pointsSuffix")}
            </span>
          </p>
        </div>
      ) : null}

      {loggedIn && !data.me && items.length > 0 ? (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-3 text-center text-sm text-muted-foreground sm:flex-row sm:text-left">
          <span className="inline-flex items-center gap-2">
            <Flame className="size-4 text-brand-amber" /> {t("notRanked")}
          </span>
          <Button asChild variant="gradient" size="sm">
            <Link href="/play/character">
              <Sparkles className="size-4" /> {t("playNow")}
            </Link>
          </Button>
        </div>
      ) : null}

      <p className="text-center text-[11px] text-muted-foreground">{t("updated")}</p>
    </div>
  );
}
