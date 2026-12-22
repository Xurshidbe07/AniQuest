import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, getRequestIp } from "@/lib/api/response";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { getDailyStatus } from "@/lib/daily/status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const ip = getRequestIp(request);
  const rate = await checkRateLimit(`daily:get:${user?.id ?? ip}`, 120, 60);
  if (!rate.success) {
    return apiError("rateLimited", 429, { headers: rateLimitHeaders(rate) });
  }
  try {
    const locale = user?.locale ?? "uz";
    const status = await getDailyStatus(user?.id ?? null, locale);
    return NextResponse.json(status, {
      headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rate) },
    });
  } catch (error) {
    console.error("[api/daily] xato:", error);
    return apiError("generic", 500);
  }
}
