import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, getRequestIp, validationError } from "@/lib/api/response";
import { idSchema } from "@/lib/api/schemas";
import { gameErrorResponse } from "@/lib/api/game-route";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { finishGame } from "@/lib/game/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  const ip = getRequestIp(request);
  const rate = await checkRateLimit(`games:finish:${user?.id ?? ip}`, 60, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return validationError(parsedId.error);

  try {
    const summary = await finishGame({
      sessionId: parsedId.data,
      user: user ? { id: user.id } : null,
    });
    return NextResponse.json(
      { summary },
      { headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) } },
    );
  } catch (error) {
    return gameErrorResponse(error);
  }
}
