import "server-only";
import { prisma } from "@/lib/db/prisma";
import { ALLOWED_ROUNDS } from "@/lib/game/types";
import { FRANCHISES } from "./franchises";

export type FranchiseQuiz = {
  /** Franshizaning asosiy animesi (o‘yin shu ID bilan boshlanadi). */
  animeId: string;
  title: string;
  /** Shu tilda tasdiqlangan syujet savollari soni. */
  questions: number;
};

/** Syujet savollari eng qisqa o‘yinga yetadigan franshizalar (mashhurlik tartibida). */
export async function listFranchiseQuizzes(locale: "uz" | "ru" | "en"): Promise<FranchiseQuiz[]> {
  const rows = await prisma.anime.findMany({
    where: { titleRomaji: { in: FRANCHISES.flatMap((franchise) => [...franchise.anime]) } },
    select: {
      id: true,
      titleRomaji: true,
      _count: { select: { questions: { where: { status: "approved", locale, category: "plot" } } } },
    },
  });
  const byTitle = new Map(rows.map((row) => [row.titleRomaji, row]));

  return FRANCHISES.flatMap((franchise) => {
    const present = franchise.anime.flatMap((title) => byTitle.get(title) ?? []);
    const questions = present.reduce((sum, row) => sum + row._count.questions, 0);
    const main = present[0];
    return main && questions >= ALLOWED_ROUNDS[0]
      ? [{ animeId: main.id, title: franchise.title, questions }]
      : [];
  });
}
