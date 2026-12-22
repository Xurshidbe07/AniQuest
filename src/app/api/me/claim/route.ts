import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, readJson, validationError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { recalculateUserStats } from "@/lib/game/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const claimSchema = z.object({
  sessionIds: z.array(z.string().min(1).max(64)).min(1).max(50),
});

/**
 * Mehmon sifatida yakunlangan sessiyalarni hisobga biriktiradi.
 * Faqat userId = null va finished sessiyalar qabul qilinadi — boshqa foydalanuvchi
 * sessiyasini egallab olishning iloji yo‘q.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError("unauthorized", 401);

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = claimSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  const result = await prisma.gameSession.updateMany({
    where: {
      id: { in: parsed.data.sessionIds },
      userId: null,
      status: "finished",
      mode: { not: "daily" },
    },
    data: { userId: user.id },
  });

  const stats = await recalculateUserStats(prisma, user.id);
  return NextResponse.json({ claimed: result.count, stats }, { status: 200 });
}
