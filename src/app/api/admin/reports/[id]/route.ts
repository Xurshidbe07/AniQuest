import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { apiError, readJson, validationError } from "@/lib/api/response";
import { idSchema, updateReportSchema } from "@/lib/api/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/admin/reports/[id] — hisobot holatini o‘zgartirish. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id: rawId } = await context.params;
  const parsedId = idSchema.safeParse(rawId);
  if (!parsedId.success) return validationError(parsedId.error);

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = updateReportSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  const updated = await prisma.report.updateMany({
    where: { id: parsedId.data },
    data: { status: parsed.data.status },
  });
  if (updated.count === 0) return apiError("notFound", 404);

  return NextResponse.json({ ok: true, id: parsedId.data, status: parsed.data.status });
}
