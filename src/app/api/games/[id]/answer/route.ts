import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, getRequestIp, readJson, validationError } from "@/lib/api/response";
import { answerRoundSchema, idSchema } from "@/lib/api/schemas";
import { gameErrorResponse } from "@/lib/api/game-route";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { answerGameRound } from "@/lib/game/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  const ip = getRequestIp(request);
  const rate = await checkRateLimit(`games:answer:${user?.id ?? ip}`, 240, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return validationError(parsedId.error);

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = answerRoundSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const result = await answerGameRound({
      sessionId: parsedId.data,
      roundNo: parsed.data.roundNo,
      answer: parsed.data.answer,
      bonus: parsed.data.bonus,
      skip: parsed.data.skip,
      user: user ? { id: user.id } : null,
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) },
    });
  } catch (error) {
    return gameErrorResponse(error);
  }
}
