import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, getRequestIp, readJson, validationError } from "@/lib/api/response";
import { createGameSchema } from "@/lib/api/schemas";
import { gameErrorResponse } from "@/lib/api/game-route";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { createGame } from "@/lib/game/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const ip = getRequestIp(request);
  const rate = await checkRateLimit(`games:create:${user?.id ?? ip}`, 40, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = createGameSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  const locale = parsed.data.locale ?? user?.locale ?? "uz";
  try {
    const result = await createGame(
      {
        mode: parsed.data.mode,
        difficulty: parsed.data.difficulty,
        rounds: parsed.data.rounds,
        locale,
        animeId: parsed.data.animeId ?? null,
        progressive: parsed.data.progressive ?? false,
      },
      user ? { id: user.id } : null,
    );
    return NextResponse.json(result, {
      status: 201,
      headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) },
    });
  } catch (error) {
    return gameErrorResponse(error);
  }
}
