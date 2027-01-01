import { NextResponse } from "next/server";
import { apiError, validationError } from "@/lib/api/response";
import { ALLOWED_ROUND_COUNTS, idSchema, localeSchema } from "@/lib/api/schemas";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Anime bo‘yicha trivia tayyorligi: tanlangan tilda shu animega tegishli
 * tasdiqlangan savollar soni va qaysi raund sonlari (10/15/20) mumkinligi.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return validationError(parsedId.error);

  const url = new URL(request.url);
  const parsedLocale = localeSchema.safeParse(url.searchParams.get("locale") ?? "uz");
  const locale = parsedLocale.success ? parsedLocale.data : "uz";

  try {
    const anime = await prisma.anime.findUnique({
      where: { id: parsedId.data },
      select: { id: true, titleRomaji: true, titleEnglish: true, year: true, coverUrl: true },
    });
    if (!anime) return apiError("notFound", 404);

    const totalQuestions = await prisma.question.count({
      where: {
        status: "approved",
        locale,
        animeId: anime.id,
        NOT: [
          { dedupeKey: { startsWith: "gen:same-year:" } },
          { dedupeKey: { startsWith: "gen:earlier:" } },
        ],
      },
    });

    return NextResponse.json(
      {
        anime: {
          id: anime.id,
          title: anime.titleEnglish || anime.titleRomaji,
          titleRomaji: anime.titleRomaji,
          year: anime.year,
          coverUrl: anime.coverUrl,
        },
        totalQuestions,
        allowedRounds: ALLOWED_ROUND_COUNTS.filter((count) => totalQuestions >= count),
      },
      {
        headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
      },
    );
  } catch (error) {
    console.error("anime quiz info failed", error);
    return apiError("generic", 500);
  }
}
