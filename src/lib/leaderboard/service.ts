import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  addDaysToDateString,
  tashkentDateString,
  tashkentDayRangeUtc,
  tashkentWeekKey,
  tashkentWeekRangeUtc,
} from "@/lib/time";
import type {
  LeaderboardItem,
  LeaderboardMe,
  LeaderboardResponse,
  LeaderboardScope,
} from "./types";

type DbClient = PrismaClient | Prisma.TransactionClient;
type ScoreMap = Map<string, number>;
type ScopeTotals = { all: ScoreMap; daily: ScoreMap; weekly: ScoreMap };

export type LeaderboardPeriod = {
  scope: LeaderboardScope;
  date: string;
  startDate: string;
  endDate: string;
  start: Date;
  end: Date;
  key: string;
};

/** Davr chegaralari (Toshkent vaqti): daily — bugun, weekly — so‘nggi 7 kun, all — barcha vaqt. */
export function leaderboardPeriod(scope: LeaderboardScope, now: Date = new Date()): LeaderboardPeriod {
  const date = tashkentDateString(now);
  if (scope === "daily") {
    const { start, end } = tashkentDayRangeUtc(date);
    return { scope, date, startDate: date, endDate: date, start, end, key: `lb:daily:${date}` };
  }
  if (scope === "weekly") {
    const startDate = addDaysToDateString(date, -6);
    const start = tashkentDayRangeUtc(startDate).start;
    const end = tashkentDayRangeUtc(date).end;
    return {
      scope,
      date,
      startDate,
      endDate: date,
      start,
      end,
      key: `lb:weekly:${date}`,
    };
  }
  const { end } = tashkentDayRangeUtc(date);
  return {
    scope,
    date,
    startDate: "1970-01-01",
    endDate: date,
    start: new Date(0),
    end,
    key: "lb:all",
  };
}

function keyFor(scope: LeaderboardScope, period: LeaderboardPeriod): string {
  if (scope === "daily") return period.key;
  if (scope === "weekly") return period.key;
  return "lb:all";
}

function addScore(map: ScoreMap, userId: string | null, score: number) {
  if (!userId || score <= 0) return;
  map.set(userId, (map.get(userId) ?? 0) + score);
}

/** Barcha yakunlangan sessiyalardan scope bo‘yicha jamlarni hisoblaydi (DB — haqiqat manbasi). */
export async function computeTotalsFromDb(
  db: DbClient,
  now: Date = new Date(),
): Promise<{ totals: ScopeTotals; periods: Record<LeaderboardScope, LeaderboardPeriod> }> {
  const periods: Record<LeaderboardScope, LeaderboardPeriod> = {
    daily: leaderboardPeriod("daily", now),
    weekly: leaderboardPeriod("weekly", now),
    all: leaderboardPeriod("all", now),
  };
  const sessions = await db.gameSession.findMany({
    where: { status: "finished", userId: { not: null } },
    select: { userId: true, score: true, finishedAt: true },
  });

  const totals: ScopeTotals = { all: new Map(), daily: new Map(), weekly: new Map() };
  for (const session of sessions) {
    addScore(totals.all, session.userId, session.score);
    if (!session.finishedAt) continue;
    const time = session.finishedAt.getTime();
    if (time >= periods.daily.start.getTime() && time < periods.daily.end.getTime()) {
      addScore(totals.daily, session.userId, session.score);
    }
    if (time >= periods.weekly.start.getTime() && time < periods.weekly.end.getTime()) {
      addScore(totals.weekly, session.userId, session.score);
    }
  }
  return { totals, periods };
}

/** Bitta foydalanuvchi jamlarini DB dan hisoblaydi. */
export async function computeUserTotalsFromDb(
  db: DbClient,
  userId: string,
  now: Date = new Date(),
): Promise<{ all: number; daily: number; weekly: number }> {
  const periods = {
    daily: leaderboardPeriod("daily", now),
    weekly: leaderboardPeriod("weekly", now),
  };
  const sessions = await db.gameSession.findMany({
    where: { status: "finished", userId },
    select: { score: true, finishedAt: true },
  });
  let all = 0;
  let daily = 0;
  let weekly = 0;
  for (const session of sessions) {
    all += session.score;
    if (!session.finishedAt) continue;
    const time = session.finishedAt.getTime();
    if (time >= periods.daily.start.getTime() && time < periods.daily.end.getTime()) daily += session.score;
    if (time >= periods.weekly.start.getTime() && time < periods.weekly.end.getTime()) weekly += session.score;
  }
  return { all, daily, weekly };
}

/* ────────────────────────── Xotira (Redis bo‘lmaganda) ────────────────────────── */

type MemoryState = {
  sets: Map<string, ScoreMap>;
  periods: Partial<Record<LeaderboardScope, LeaderboardPeriod>>;
};

const globalStore = globalThis as unknown as { __animeQuizLeaderboard?: MemoryState };
const memory: MemoryState =
  globalStore.__animeQuizLeaderboard ?? { sets: new Map(), periods: {} };
globalStore.__animeQuizLeaderboard = memory;

function memoryKeyFor(period: LeaderboardPeriod, scope: LeaderboardScope): string {
  return keyFor(scope, period);
}

function writeMemoryTotals(totals: ScopeTotals, periods: Record<LeaderboardScope, LeaderboardPeriod>) {
  for (const scope of ["daily", "weekly", "all"] as const) {
    memory.sets.set(keyFor(scope, periods[scope]), new Map(totals[scope]));
    memory.periods[scope] = periods[scope];
  }
}

/* ────────────────────────── Upstash Redis ────────────────────────── */

type RedisLike = {
  zrange: (key: string, start: number, stop: number, options?: Record<string, unknown>) => Promise<unknown>;
  zadd: (key: string, entry: { score: number; member: string }) => Promise<unknown>;
  zrem: (key: string, members: string | string[]) => Promise<unknown>;
  zcard: (key: string) => Promise<number>;
  zrevrank: (key: string, member: string) => Promise<number | null>;
  zscore: (key: string, member: string) => Promise<number | string | null>;
  del: (key: string) => Promise<unknown>;
  expire: (key: string, seconds: number) => Promise<unknown>;
};

let cachedRedis: { url: string; token: string; client: RedisLike } | null = null;

export async function getLeaderboardRedis(): Promise<RedisLike | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  if (cachedRedis && cachedRedis.url === url && cachedRedis.token === token) return cachedRedis.client;
  try {
    const mod = await import("@upstash/redis");
    const client = new mod.Redis({ url, token }) as unknown as RedisLike;
    cachedRedis = { url, token, client };
    return client;
  } catch (error) {
    console.warn("[leaderboard] Upstash Redis ulanmadi, xotira/DB fallback:", error);
    return null;
  }
}

function parseZrange(raw: unknown): Array<{ member: string; score: number }> {
  if (!Array.isArray(raw)) return [];
  const result: Array<{ member: string; score: number }> = [];
  if (raw.length > 0 && typeof raw[0] === "object" && raw[0] !== null && "member" in raw[0]) {
    for (const item of raw as Array<{ member: unknown; score: unknown }>) {
      const score = Number(item.score);
      if (typeof item.member === "string" && Number.isFinite(score)) result.push({ member: item.member, score });
    }
    return result;
  }
  for (let index = 0; index + 1 < raw.length; index += 2) {
    const member = raw[index];
    const score = Number(raw[index + 1]);
    if (typeof member === "string" && Number.isFinite(score)) result.push({ member, score });
  }
  return result;
}

function ttlForScope(scope: LeaderboardScope): number | null {
  if (scope === "daily") return 48 * 60 * 60;
  if (scope === "weekly") return 9 * 24 * 60 * 60;
  return null;
}

async function writeRedisTotals(
  redis: RedisLike,
  totals: ScopeTotals,
  periods: Record<LeaderboardScope, LeaderboardPeriod>,
) {
  for (const scope of ["daily", "weekly", "all"] as const) {
    const key = keyFor(scope, periods[scope]);
    await redis.del(key);
    const entries = [...totals[scope].entries()].filter(([, score]) => score > 0);
    for (let index = 0; index < entries.length; index += 50) {
      const chunk = entries.slice(index, index + 50);
      for (const [member, score] of chunk) {
        await redis.zadd(key, { score, member });
      }
    }
    const ttl = ttlForScope(scope);
    if (ttl) await redis.expire(key, ttl);
  }
}

/** DB dan to‘liq qayta qurish: Redis (sozlangan bo‘lsa) va xotiraga yozadi. */
export async function rebuildLeaderboard(
  now: Date = new Date(),
  db: DbClient = prisma,
): Promise<{
  totals: ScopeTotals;
  periods: Record<LeaderboardScope, LeaderboardPeriod>;
  redisUpdated: boolean;
}> {
  const { totals, periods } = await computeTotalsFromDb(db, now);
  writeMemoryTotals(totals, periods);

  let redisUpdated = false;
  const redis = await getLeaderboardRedis();
  if (redis) {
    try {
      await writeRedisTotals(redis, totals, periods);
      redisUpdated = true;
    } catch (error) {
      console.warn("[leaderboard] Redis rebuild xatosi, xotira/DB ishlatiladi:", error);
    }
  }
  return { totals, periods, redisUpdated };
}

async function ensureMemory(now: Date, db: DbClient = prisma) {
  const check = (scope: LeaderboardScope) => {
    const period = leaderboardPeriod(scope, now);
    const key = memoryKeyFor(period, scope);
    return memory.sets.has(key);
  };
  if (!check("daily") || !check("weekly") || !check("all")) {
    const { totals, periods } = await computeTotalsFromDb(db, now);
    writeMemoryTotals(totals, periods);
  }
}

async function ensureRedis(redis: RedisLike, now: Date, requireAll: boolean, db: DbClient = prisma) {
  const scopes: LeaderboardScope[] = requireAll ? ["daily", "weekly", "all"] : ["daily", "weekly", "all"];
  let missing = false;
  for (const scope of scopes) {
    const period = leaderboardPeriod(scope, now);
    const count = await redis.zcard(keyFor(scope, period));
    if (count === 0) {
      missing = true;
      break;
    }
  }
  if (missing) {
    const { totals, periods } = await computeTotalsFromDb(db, now);
    await writeRedisTotals(redis, totals, periods);
  }
}

/**
 * Sessiya yakunlangach foydalanuvchining scope jamlarini DB dan qayta hisoblab,
 * xotira va Redis sorted setlarga yozadi. Redis yo‘q yoki xato bo‘lsa — davom etadi.
 */
export async function syncUserToLeaderboard(userId: string, now: Date = new Date()): Promise<void> {
  try {
    const totals = await computeUserTotalsFromDb(prisma, userId, now);
    await ensureMemory(now);
    const scopeKeys: Array<{ scope: LeaderboardScope; score: number }> = [
      { scope: "daily", score: totals.daily },
      { scope: "weekly", score: totals.weekly },
      { scope: "all", score: totals.all },
    ];
    for (const { scope, score } of scopeKeys) {
      const key = keyFor(scope, leaderboardPeriod(scope, now));
      const set = memory.sets.get(key) ?? new Map<string, number>();
      if (score > 0) set.set(userId, score);
      else set.delete(userId);
      memory.sets.set(key, set);
    }

    const redis = await getLeaderboardRedis();
    if (!redis) return;
    try {
      await ensureRedis(redis, now, true);
      for (const { scope, score } of scopeKeys) {
        const key = keyFor(scope, leaderboardPeriod(scope, now));
        if (score > 0) {
          await redis.zadd(key, { score, member: userId });
          const ttl = ttlForScope(scope);
          if (ttl) await redis.expire(key, ttl);
        } else {
          await redis.zrem(key, userId);
        }
      }
    } catch (error) {
      console.warn("[leaderboard] Redis sinxronlash xatosi:", error);
    }
  } catch (error) {
    console.error("[leaderboard] onSessionFinished sinxronlash xatosi:", error);
  }
}

/* ────────────────────────── O‘qish ────────────────────────── */

function sortScores(map: ScoreMap): Array<[string, number]> {
  return [...map.entries()]
    .filter(([, score]) => score > 0)
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

async function readScoresFromRedis(
  redis: RedisLike,
  scope: LeaderboardScope,
  period: LeaderboardPeriod,
  now: Date,
): Promise<{ map: ScoreMap; total: number }> {
  const key = keyFor(scope, period);
  await ensureRedis(redis, now, false);
  const total = await redis.zcard(key);
  // Katta tie guruhlarini ham qamrab olish uchun top-ro‘yxatdan ko‘proq olamiz.
  const raw = await redis.zrange(key, 0, Math.max(199, 50), { rev: true, withScores: true });
  const parsed = parseZrange(raw);
  const map: ScoreMap = new Map();
  for (const entry of parsed) map.set(entry.member, entry.score);
  return { map, total };
}

async function readScoresFromDb(
  scope: LeaderboardScope,
  now: Date,
): Promise<{ map: ScoreMap; total: number }> {
  const { totals } = await computeTotalsFromDb(prisma, now);
  const map = totals[scope];
  return { map, total: [...map.values()].filter((score) => score > 0).length };
}

async function readScopeScores(
  scope: LeaderboardScope,
  period: LeaderboardPeriod,
  now: Date,
): Promise<{ map: ScoreMap; total: number; backend: "redis" | "memory" | "db" }> {
  const redis = await getLeaderboardRedis();
  if (redis) {
    try {
      const { map, total } = await readScoresFromRedis(redis, scope, period, now);
      return { map, total: Math.max(total, map.size), backend: "redis" };
    } catch (error) {
      console.warn("[leaderboard] Redis o‘qish xatosi, DB fallback:", error);
    }
  }
  try {
    await ensureMemory(now);
    const key = keyFor(scope, period);
    const set = memory.sets.get(key) ?? new Map<string, number>();
    return { map: new Map(set), total: [...set.values()].filter((score) => score > 0).length, backend: "memory" };
  } catch (error) {
    console.warn("[leaderboard] Xotira xatosi, DB fallback:", error);
  }
  const fallback = await readScoresFromDb(scope, now);
  return { ...fallback, backend: "db" };
}

export async function getLeaderboard(input: {
  scope: LeaderboardScope;
  limit?: number;
  userId?: string | null;
  now?: Date;
}): Promise<LeaderboardResponse> {
  const now = input.now ?? new Date();
  const limit = Math.min(100, Math.max(1, Math.floor(input.limit ?? 50)));
  const period = leaderboardPeriod(input.scope, now);
  const { map, total, backend } = await readScopeScores(input.scope, period, now);
  const sorted = sortScores(map);

  const top = sorted.slice(0, limit);
  const userIds = new Set(top.map(([id]) => id));
  if (input.userId) userIds.add(input.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: [...userIds] } },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      stats: { select: { level: true, xp: true } },
    },
  });
  const usersById = new Map(users.map((user) => [user.id, user]));
  const displayName = (id: string): string => {
    const user = usersById.get(id);
    return user?.name?.trim() || user?.email?.split("@")[0] || "User";
  };

  const items: LeaderboardItem[] = top.map(([id, score], index) => {
    const user = usersById.get(id);
    return {
      rank: index + 1,
      userId: id,
      name: displayName(id),
      image: user?.image ?? null,
      score,
      level: user?.stats?.level ?? 0,
      xp: user?.stats?.xp ?? 0,
      isMe: Boolean(input.userId && input.userId === id),
    };
  });

  let me: LeaderboardMe | null = null;
  if (input.userId) {
    const index = sorted.findIndex(([id]) => id === input.userId);
    if (index >= 0) {
      const score = sorted[index]?.[1] ?? 0;
      const user = usersById.get(input.userId);
      me = {
        rank: index + 1,
        score,
        level: user?.stats?.level ?? 0,
        xp: user?.stats?.xp ?? 0,
      };
    }
  }

  return {
    scope: input.scope,
    period: {
      date: period.date,
      startDate: period.startDate,
      endDate: period.endDate,
      start: period.start.toISOString(),
      end: period.end.toISOString(),
    },
    items,
    me,
    total: Math.max(total, sorted.length),
    limit,
    updatedAt: now.toISOString(),
    backend,
  };
}

/** Testlar uchun xotira holatini tozalash. */
export function resetLeaderboardMemory() {
  memory.sets.clear();
  memory.periods = {};
}

export { tashkentWeekKey, tashkentWeekRangeUtc };
