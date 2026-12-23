import {
  Brain,
  CalendarCheck,
  Crown,
  Eye,
  Flame,
  Gamepad2,
  Medal,
  Music,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { AchievementKey } from "@/lib/game/stats";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const ACHIEVEMENT_ICONS: Record<AchievementKey, LucideIcon> = {
  firstGame: Gamepad2,
  tenGames: Medal,
  sharpEye: Eye,
  triviaMaster: Brain,
  streak3: Flame,
  streak7: Crown,
  level5: Star,
  highScore: Trophy,
  openingEar: Music,
  dailyFirst: CalendarCheck,
};

export type AchievementView = {
  key: AchievementKey;
  unlocked: boolean;
  current: number;
  target: number;
  progressPercent: number;
};

export type GameSummary = {
  id: string;
  mode: string;
  difficulty: number;
  score: number;
  correctCount: number;
  totalRounds: number;
  xpEarned: number;
  finishedAt: string;
};

export const MODE_ACCENT: Record<string, string> = {
  character: "from-brand-crimson-deep to-red-700",
  trivia: "from-brand-teal-deep to-teal-700",
  opening: "from-teal-700 to-brand-teal-deep",
  daily: "from-brand-amber to-amber-600",
};

export function AchievementGrid({
  achievements,
  labels,
  unlockedLabel,
  lockedLabel,
}: {
  achievements: AchievementView[];
  labels: (key: AchievementKey) => { title: string; description: string };
  unlockedLabel: string;
  lockedLabel: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {achievements.map((item) => {
        const Icon = ACHIEVEMENT_ICONS[item.key];
        const label = labels(item.key);
        return (
          <div
            key={item.key}
            className={cn(
              "rounded-2xl border p-4 transition",
              item.unlocked
                ? "border-brand-crimson/30 bg-gradient-to-br from-brand-crimson/10 via-card to-brand-teal/10 shadow-sm"
                : "border-border bg-card/60",
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  item.unlocked
                    ? "bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-md"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold">{label.title}</h3>
                  <Badge variant={item.unlocked ? "brand" : "muted"} className="shrink-0 text-[10px]">
                    {item.unlocked ? unlockedLabel : lockedLabel}
                  </Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{label.description}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Progress
                    value={item.progressPercent}
                    className="h-1.5"
                    indicatorClassName={item.unlocked ? "bg-gradient-to-r from-brand-crimson-deep to-brand-teal-deep" : undefined}
                    aria-label={`${label.title}: ${item.current}/${item.target}`}
                  />
                  <span className="w-10 shrink-0 text-right text-[11px] font-medium text-muted-foreground tabular-nums">
                    {item.current}/{item.target}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RecentGamesList({
  games,
  labels,
  modeLabel,
  formatDate,
  formatScore,
  formatCorrect,
}: {
  games: GameSummary[];
  labels: { empty: string };
  modeLabel: (mode: string) => string;
  formatDate: (iso: string) => string;
  formatScore: (score: number) => string;
  formatCorrect: (correct: number, total: number) => string;
}) {
  if (games.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        {labels.empty}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card">
      {games.map((game) => (
        <li key={game.id} className="flex items-center gap-3 px-4 py-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white",
              MODE_ACCENT[game.mode] ?? "from-slate-500 to-slate-600",
            )}
          >
            {game.score}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{modeLabel(game.mode)}</p>
            <p className="text-xs text-muted-foreground">
              {formatCorrect(game.correctCount, game.totalRounds)} · {formatDate(game.finishedAt)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold tabular-nums">{formatScore(game.score)}</p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400">+{game.xpEarned} XP</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
