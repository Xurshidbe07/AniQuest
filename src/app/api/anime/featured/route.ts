import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { localeSchema } from "@/lib/api/schemas";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Tezkor tanlash uchun kamida 5 ta tasdiqlangan savoli bor eng mashhur animelar ro‘yxati.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsedLocale = localeSchema.safeParse(url.searchParams.get("locale") ?? "uz");
  const locale = parsedLocale.success ? parsedLocale.data : "uz";

  try {
    const grouped = await prisma.question.groupBy({
      by: ["animeId"],
      where: {
        status: "approved",
        locale,
        animeId: { not: null },
      },
      _count: { _all: true },
    });

    const eligibleIds = grouped
      .filter((row) => row.animeId !== null && row._count._all >= 10)
      .map((row) => row.animeId as string);

    if (eligibleIds.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const countsById = new Map(
      grouped
        .filter((row) => row.animeId !== null)
        .map((row) => [row.animeId as string, row._count._all]),
    );

    const animeList = await prisma.anime.findMany({
      where: { id: { in: eligibleIds } },
      orderBy: [{ popularity: "desc" }, { id: "asc" }],
      take: 12,
      select: {
        id: true,
        titleRomaji: true,
        titleEnglish: true,
        year: true,
      },
    });

    return NextResponse.json(
      {
        items: animeList.map((item) => ({
          id: item.id,
          title: item.titleEnglish || item.titleRomaji,
          titleRomaji: item.titleRomaji,
          year: item.year,
          questionCount: countsById.get(item.id) ?? 0,
        })),
      },
      {
        headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
      },
    );
  } catch (error) {
    console.error("featured anime failed", error);
    return apiError("generic", 500);
  }
}
