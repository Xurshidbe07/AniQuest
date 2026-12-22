import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, readJson, validationError } from "@/lib/api/response";
import { localeSchema } from "@/lib/api/schemas";
import { gameErrorResponse } from "@/lib/api/game-route";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { startDailyChallenge } from "@/lib/daily/start";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const startDailySchema = z
  .object({ locale: localeSchema.optional() })
  .passthrough()
  .optional();

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("loginRequired", 401, { headers: { "Cache-Control": "no-store" } });
  }
  const rate = await checkRateLimit(`daily:start:${user.id}`, 20, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }

  const raw = await readJson(request);
  if (!raw.ok) return raw.response;
  const parsed = startDailySchema.safeParse(raw.data ?? {});
  if (!parsed.success) return validationError(parsed.error);

  try {
    const result = await startDailyChallenge({
      userId: user.id,
      locale: parsed.data?.locale ?? user.locale,
    });
    return NextResponse.json(
      { ...result.response, date: result.date, resumed: result.resumed },
      { status: 201, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) } },
    );
  } catch (error) {
    return gameErrorResponse(error);
  }
}
