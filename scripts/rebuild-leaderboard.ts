/**
 * Reytingni PostgreSQL dagi yakunlangan sessiyalardan to‘liq qayta qurish.
 * Redis (Upstash) sozlangan bo‘lsa — sorted setlar qayta yoziladi; xotira ham yangilanadi.
 *
 *   npm run leaderboard:rebuild
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { rebuildLeaderboard } from "../src/lib/leaderboard/service";

async function main() {
  const startedAt = Date.now();
  const result = await rebuildLeaderboard(new Date());
  const summary = {
    allUsers: result.totals.all.size,
    dailyUsers: result.totals.daily.size,
    weeklyUsers: result.totals.weekly.size,
    allScore: [...result.totals.all.values()].reduce((sum, score) => sum + score, 0),
    redisConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    redisUpdated: result.redisUpdated,
    keys: {
      all: "lb:all",
      daily: result.periods.daily.key,
      weekly: result.periods.weekly.key,
    },
    durationMs: Date.now() - startedAt,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (summary.redisConfigured && !summary.redisUpdated) {
    throw new Error("Redis sozlangan, lekin yangilanmadi — ulanish sozlamalarini tekshiring.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
