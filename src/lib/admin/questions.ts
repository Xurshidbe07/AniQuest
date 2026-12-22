import "server-only";
import type { Prisma } from "@prisma/client";
import type { AdminQuestion } from "./types";

export const adminQuestionInclude = {
  options: { orderBy: { sortOrder: "asc" } },
  anime: { select: { titleRomaji: true, titleEnglish: true } },
} satisfies Prisma.QuestionInclude;

export type QuestionWithRelations = Prisma.QuestionGetPayload<{
  include: typeof adminQuestionInclude;
}>;

export function toAdminQuestion(question: QuestionWithRelations): AdminQuestion {
  const anime = question.anime;
  return {
    id: question.id,
    text: question.text,
    explanation: question.explanation,
    category: question.category,
    difficulty: question.difficulty,
    locale: question.locale,
    status: question.status,
    animeId: question.animeId,
    animeTitle: anime ? (anime.titleEnglish?.trim() || anime.titleRomaji) : null,
    source: question.source,
    createdBy: question.createdBy,
    createdAt: question.createdAt.toISOString(),
    updatedAt: question.updatedAt.toISOString(),
    options: question.options.map((option) => ({
      id: option.id,
      text: option.text,
      isCorrect: option.isCorrect,
    })),
  };
}

/** Bo‘sh `?status=&locale=` kabi query parametrlarini e’tiborsiz qoldiradi. */
export function compactSearchParams(url: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of new URL(url).searchParams.entries()) {
    const trimmed = value.trim();
    if (key === "q") {
      if (trimmed.length > 0) result[key] = trimmed;
      continue;
    }
    if (trimmed.length > 0) result[key] = trimmed;
  }
  return result;
}
