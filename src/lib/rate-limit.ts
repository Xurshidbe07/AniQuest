/**
 * Rate limiting: Upstash Redis (REST) sozlangan bo‘lsa Redis, aks holda
 * jarayon xotirasidagi sliding-window hisoblagich ishlatiladi.
 */

type MemoryEntry = { timestamps: number[] };

const globalStore = globalThis as unknown as { __animeQuizRateLimit?: Map<string, MemoryEntry> };
const memory: Map<string, MemoryEntry> = globalStore.__animeQuizRateLimit ?? new Map();
globalStore.__animeQuizRateLimit = memory;

export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  backend: "redis" | "memory";
};

type RedisLike = {
  incr: (key: string) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<unknown>;
  pttl?: (key: string) => Promise<number>;
};

async function getRedis(): Promise<RedisLike | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const mod = await import("@upstash/redis");
    return new mod.Redis({ url, token }) as unknown as RedisLike;
  } catch {
    return null;
  }
}

function memoryLimit(key: string, limit: number, windowSec: number): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const entry = memory.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((timestamp) => now - timestamp < windowMs);

  const success = entry.timestamps.length < limit;
  if (success) entry.timestamps.push(now);
  memory.set(key, entry);

  if (memory.size > 5000) {
    for (const [mapKey, value] of memory) {
      if (value.timestamps.every((timestamp) => now - timestamp >= windowMs)) memory.delete(mapKey);
    }
  }

  const oldest = entry.timestamps[0] ?? now;
  return {
    success,
    limit,
    remaining: Math.max(0, limit - entry.timestamps.length),
    resetAt: oldest + windowMs,
    backend: "memory",
  };
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const redis = await getRedis();
  if (redis) {
    try {
      const bucket = Math.floor(Date.now() / (windowSec * 1000));
      const redisKey = `rl:${key}:${bucket}`;
      const count = await redis.incr(redisKey);
      if (count === 1) await redis.expire(redisKey, windowSec);
      return {
        success: count <= limit,
        limit,
        remaining: Math.max(0, limit - count),
        resetAt: (bucket + 1) * windowSec * 1000,
        backend: "redis",
      };
    } catch {
      // Redis vaqtincha ishlamasa — xotira fallback.
    }
  }
  return memoryLimit(key, limit, windowSec);
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}

/** Testlar uchun xotirani tozalash. */
export function resetMemoryRateLimit() {
  memory.clear();
}
