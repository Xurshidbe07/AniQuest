import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, getRequestIp, validationError } from "@/lib/api/response";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { getLeaderboard } from "@/lib/leaderboard/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const leaderboardQuerySchema = z.object({
  scope: z.enum(["daily", "weekly", "all"]).default("all"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const ip = getRequestIp(request);
  const rate = await checkRateLimit(`leaderboard:get:${user?.id ?? ip}`, 180, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }

  const url = new URL(request.url);
  const raw: Record<string, string> = {};
  const scope = url.searchParams.get("scope");
  const limit = url.searchParams.get("limit");
  if (scope !== null && scope !== "") raw.scope = scope;
  if (limit !== null && limit !== "") raw.limit = limit;

  const parsed = leaderboardQuerySchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const data = await getLeaderboard({
      scope: parsed.data.scope,
      limit: parsed.data.limit,
      userId: user?.id ?? null,
    });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) },
    });
  } catch (error) {
    console.error("[api/leaderboard] xato:", error);
    return apiError("generic", 500);
  }
}
