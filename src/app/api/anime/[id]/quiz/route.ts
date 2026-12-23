import { NextResponse } from "next/server";
import { apiError, validationError } from "@/lib/api/response";
import { idSchema, localeSchema } from "@/lib/api/schemas";
import { prisma } from "@/lib/db/prisma";
import { animeQuestionWhere } from "@/lib/game/selection";
import { ALLOWED_ROUNDS } from "@/lib/game/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Anime bo‘yicha trivia tayyorligi: tanlangan tilda shu anime (va uning
 * franshizasi) bo‘yicha tasdiqlangan savollar soni, ulardan syujet savollari
 * nechtaligi va qaysi raund sonlari (10/15/20) mumkinligi.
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

    const where = {
      status: "approved" as const,
      locale,
      ...(await animeQuestionWhere(prisma, anime.id)),
    };
    const [totalQuestions, loreQuestions] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.count({ where: { ...where, category: "plot" } }),
    ]);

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
        loreQuestions,
        allowedRounds: ALLOWED_ROUNDS.filter((count) => totalQuestions >= count),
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
