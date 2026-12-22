import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, validationError } from "@/lib/api/response";
import { isAuthorizedCron } from "@/lib/security/cron";
import { ensureDailyChallenge } from "@/lib/daily/challenge";
import { GameError } from "@/lib/game/errors";
import { tashkentDateString } from "@/lib/time";
import type { DailyCronResponse } from "@/lib/daily/types";
import type { DailyConfig } from "@/lib/daily/selection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

async function handle(request: Request) {
  if (!isAuthorizedCron(request)) {
    return apiError("unauthorized", 401, { headers: { "Cache-Control": "no-store" } });
  }
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({ date: url.searchParams.get("date") ?? undefined });
  if (!parsed.success) return validationError(parsed.error);

  const date = parsed.data.date ?? tashkentDateString();
  try {
    const { challenge, created, config } = await ensureDailyChallenge(date);
    const c = config as DailyConfig;
    const body: DailyCronResponse = {
      ok: true,
      date: challenge.date,
      created,
      picks: c.picks.map((pick) => ({ kind: pick.kind })),
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof GameError) {
      return apiError(error.code, error.status, { message: error.message, headers: { "Cache-Control": "no-store" } });
    }
    console.error("[cron/daily] xato:", error);
    return apiError("generic", 500);
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
