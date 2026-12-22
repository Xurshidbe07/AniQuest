import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { apiError, readJson, validationError } from "@/lib/api/response";
import { idSchema, updateQuestionSchema } from "@/lib/api/schemas";
import { adminQuestionInclude, toAdminQuestion } from "@/lib/admin/questions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/admin/questions/[id] — savolni tahrirlash yoki statusini o‘zgartirish. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const parsedId = idSchema.safeParse(rawId);
  if (!parsedId.success) return validationError(parsedId.error);
  const id = parsedId.data;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = updateQuestionSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  const existing = await prisma.question.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) return apiError("notFound", 404);

  const { options, animeId, ...fields } = parsed.data;

  if (typeof animeId === "string") {
    const anime = await prisma.anime.findUnique({
      where: { id: animeId },
      select: { id: true },
    });
    if (!anime) {
      return apiError("invalidInput", 400, {
        message: "Tanlangan anime topilmadi",
        details: [{ path: "animeId", message: "Anime topilmadi" }],
      });
    }
  }

  const updated = await prisma.question.update({
    where: { id },
    data: {
      ...fields,
      ...(animeId !== undefined ? { animeId } : {}),
      ...(options
        ? {
            options: {
              deleteMany: {},
              create: options.map((option, index) => ({
                text: option.text,
                isCorrect: option.isCorrect,
                sortOrder: index,
              })),
            },
          }
        : {}),
    },
    include: adminQuestionInclude,
  });

  return NextResponse.json(
    { question: toAdminQuestion(updated) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** DELETE /api/admin/questions/[id] */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const parsedId = idSchema.safeParse(rawId);
  if (!parsedId.success) return validationError(parsedId.error);

  const deleted = await prisma.question.deleteMany({ where: { id: parsedId.data } });
  if (deleted.count === 0) return apiError("notFound", 404);

  return NextResponse.json({ ok: true, id: parsedId.data });
}
