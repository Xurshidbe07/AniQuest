import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { apiError, readJson, validationError } from "@/lib/api/response";
import { adminQuestionQuerySchema, createQuestionSchema } from "@/lib/api/schemas";
import {
  adminQuestionInclude,
  compactSearchParams,
  toAdminQuestion,
} from "@/lib/admin/questions";
import type { AdminQuestionListResponse, AdminQuestionStats } from "@/lib/admin/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/questions?status=pending|approved|rejected|all&locale=&category=&q=&page=&limit= */
export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const parsed = adminQuestionQuerySchema.safeParse(compactSearchParams(request.url));
  if (!parsed.success) return validationError(parsed.error);
  const { status, locale, category, q, page, limit } = parsed.data;

  const where: Prisma.QuestionWhereInput = {};
  if (status === "pending" || status === "draft") where.status = "draft";
  else if (status !== "all") where.status = status;
  if (locale) where.locale = locale;
  if (category) where.category = category;
  if (q) {
    where.OR = [
      { text: { contains: q, mode: "insensitive" } },
      { explanation: { contains: q, mode: "insensitive" } },
    ];
  }

  const [items, total, grouped, openReports] = await Promise.all([
    prisma.question.findMany({
      where,
      include: adminQuestionInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.question.count({ where }),
    prisma.question.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.report.count({ where: { status: "open" } }),
  ]);

  const stats: AdminQuestionStats = { draft: 0, approved: 0, rejected: 0, openReports };
  for (const row of grouped) {
    if (row.status === "draft") stats.draft = row._count._all;
    else if (row.status === "approved") stats.approved = row._count._all;
    else if (row.status === "rejected") stats.rejected = row._count._all;
  }

  const response: AdminQuestionListResponse = {
    items: items.map(toAdminQuestion),
    total,
    page,
    limit,
    stats,
  };
  return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
}

/** POST /api/admin/questions — yangi savol yaratish. */
export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = createQuestionSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  if (data.animeId) {
    const anime = await prisma.anime.findUnique({
      where: { id: data.animeId },
      select: { id: true },
    });
    if (!anime) {
      return apiError("invalidInput", 400, {
        message: "Tanlangan anime topilmadi",
        details: [{ path: "animeId", message: "Anime topilmadi" }],
      });
    }
  }

  const created = await prisma.question.create({
    data: {
      text: data.text,
      explanation: data.explanation,
      category: data.category,
      difficulty: data.difficulty,
      locale: data.locale,
      animeId: data.animeId ?? null,
      status: data.status,
      source: "manual",
      createdBy: guard.user.id,
      options: {
        create: data.options.map((option, index) => ({
          text: option.text,
          isCorrect: option.isCorrect,
          sortOrder: index,
        })),
      },
    },
    include: adminQuestionInclude,
  });

  return NextResponse.json(
    { question: toAdminQuestion(created) },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
