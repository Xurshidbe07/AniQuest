import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { validationError } from "@/lib/api/response";
import { adminReportQuerySchema } from "@/lib/api/schemas";
import { compactSearchParams } from "@/lib/admin/questions";
import type { AdminReport, AdminReportListResponse } from "@/lib/admin/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/reports?status=open|resolved|dismissed|all&limit= */
export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const parsed = adminReportQuerySchema.safeParse(compactSearchParams(request.url));
  if (!parsed.success) return validationError(parsed.error);
  const { status, limit } = parsed.data;

  const [rows, grouped] = await Promise.all([
    prisma.report.findMany({
      where: status === "all" ? {} : { status },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.report.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = { open: 0, resolved: 0, dismissed: 0 };
  for (const row of grouped) counts[row.status] = row._count._all;

  const items: AdminReport[] = rows.map((report) => ({
    id: report.id,
    targetType: report.targetType,
    targetId: report.targetId,
    reason: report.reason,
    details: report.details,
    status: report.status,
    reporterName: report.user?.name ?? null,
    reporterEmail: report.user?.email ?? null,
    createdAt: report.createdAt.toISOString(),
  }));

  const response: AdminReportListResponse = { items, counts };
  return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
}
