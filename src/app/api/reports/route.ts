import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, getRequestIp, readJson, validationError } from "@/lib/api/response";
import { createReportSchema } from "@/lib/api/schemas";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/reports — xato rasm/savol/audio haqida hisobot yuborish (mehmon ham mumkin). */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  const ip = getRequestIp(request);
  const rate = await checkRateLimit(`reports:create:${user?.id ?? ip}`, 10, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }

  const raw = await readJson(request);
  if (!raw.ok) return raw.response;
  const parsed = createReportSchema.safeParse(raw.data);
  if (!parsed.success) return validationError(parsed.error);

  const { targetType, targetId, reason, details } = parsed.data;

  try {
    const report = await prisma.report.create({
      data: {
        userId: user?.id ?? null,
        targetType,
        targetId,
        reason,
        details: details ?? null,
      },
      select: { id: true, status: true, createdAt: true },
    });
    return NextResponse.json(
      { ok: true, report },
      { status: 201, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) } },
    );
  } catch (error) {
    console.error("[api/reports] xato:", error);
    return apiError("reportFailed", 500);
  }
}
