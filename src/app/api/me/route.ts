import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError, readJson, validationError } from "@/lib/api/response";
import { getProfileData } from "@/lib/game/profile";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError("unauthorized", 401);

  const profile = await getProfileData(user.id);
  if (!profile) return apiError("notFound", 404);
  return NextResponse.json(profile, { headers: { "Cache-Control": "no-store" } });
}

const patchMeSchema = z.object({
  name: z.string().trim().min(2, "Ism kamida 2 ta belgidan iborat").max(60, "Ism juda uzun"),
});

export async function PATCH(request: Request) {
  const current = await getCurrentUser();
  if (!current) return apiError("unauthorized", 401);

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = patchMeSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  const updated = await prisma.user.update({
    where: { id: current.id },
    data: { name: parsed.data.name },
    select: { id: true, name: true, email: true, image: true, locale: true, role: true, createdAt: true },
  });

  return NextResponse.json({ user: updated });
}
