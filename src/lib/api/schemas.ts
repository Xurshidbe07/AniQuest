import { z } from "zod";

export const searchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Kamida 2 ta belgi kiriting")
    .max(80, "So‘rov juda uzun"),
  limit: z.coerce.number().int().min(1).max(8).optional(),
});

export const idSchema = z.string().min(1).max(64);

export const localeSchema = z.enum(["uz", "ru", "en"]);
export type AppLocaleCode = z.infer<typeof localeSchema>;

export const ALLOWED_ROUND_COUNTS = [10, 15, 20] as const;

export const createGameSchema = z.object({
  mode: z.enum(["character", "trivia", "opening"]),
  difficulty: z.coerce.number().int().min(1).max(5).default(3),
  rounds: z.coerce
    .number()
    .int()
    .refine((value) => (ALLOWED_ROUND_COUNTS as readonly number[]).includes(value), {
      message: "Raundlar soni 10, 15 yoki 20 bo‘lishi kerak",
    })
    .default(10),
  locale: localeSchema.optional(),
  /** Faqat trivia uchun: barcha savollar shu animega tegishli bo‘ladi. */
  animeId: idSchema.optional(),
  /** Aralash (osonidan qiyiniga) rejim. */
  progressive: z.boolean().optional(),
});

export const answerRoundSchema = z.object({
  roundNo: z.coerce.number().int().min(1).max(100),
  answer: z.string().max(120),
  bonus: z.string().max(120).optional(),
  skip: z.boolean().optional(),
  // Klient yuborgan hintsUsed ga ishonilmaydi — server DB dagi qiymatni ishlatadi.
  hintsUsed: z.coerce.number().int().min(0).max(10).optional(),
});

export const roundNoSchema = z.object({
  roundNo: z.coerce.number().int().min(1).max(100),
});

export const finishGameSchema = z.object({}).passthrough().optional();

/* ────────────────────────── Admin: savollar va hisobotlar ────────────────────────── */

export const questionCategorySchema = z.enum([
  "general",
  "characters",
  "studios",
  "music",
  "plot",
  "classics",
]);
export const questionStatusSchema = z.enum(["draft", "approved", "rejected"]);

export const questionOptionInputSchema = z.object({
  text: z.string().trim().min(1, "Variant matni bo‘sh bo‘lmasin").max(200, "Variant juda uzun"),
  isCorrect: z.boolean().default(false),
});

export const questionOptionsInputSchema = z
  .array(questionOptionInputSchema)
  .length(4, "Aynan 4 ta variant kerak")
  .superRefine((options, ctx) => {
    if (options.filter((option) => option.isCorrect).length !== 1) {
      ctx.addIssue({
        code: "custom",
        message: "Aynan bitta to‘g‘ri variant belgilanishi kerak",
      });
    }
    const texts = options.map((option) => option.text.toLowerCase());
    if (new Set(texts).size !== texts.length) {
      ctx.addIssue({ code: "custom", message: "Variantlar matni takrorlanmasligi kerak" });
    }
  });

const questionTextSchema = z
  .string()
  .trim()
  .min(8, "Savol kamida 8 belgidan iborat bo‘lsin")
  .max(500, "Savol juda uzun");
const questionExplanationSchema = z.string().trim().max(1000, "Izoh juda uzun");
const questionDifficultySchema = z.coerce.number().int().min(1).max(5);
const questionAnimeIdSchema = z.string().min(1).max(64).nullable().optional();

export const createQuestionSchema = z.object({
  text: questionTextSchema,
  explanation: questionExplanationSchema.default(""),
  category: questionCategorySchema,
  difficulty: questionDifficultySchema.default(3),
  locale: localeSchema.default("uz"),
  animeId: questionAnimeIdSchema,
  status: questionStatusSchema.default("approved"),
  options: questionOptionsInputSchema,
});

export const updateQuestionSchema = z
  .object({
    text: questionTextSchema.optional(),
    explanation: questionExplanationSchema.optional(),
    category: questionCategorySchema.optional(),
    difficulty: questionDifficultySchema.optional(),
    locale: localeSchema.optional(),
    animeId: questionAnimeIdSchema,
    status: questionStatusSchema.optional(),
    options: questionOptionsInputSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "O‘zgartirish uchun kamida bitta maydon kerak",
  });

export const adminQuestionQuerySchema = z.object({
  status: z.enum(["all", "pending", "draft", "approved", "rejected"]).default("all"),
  locale: localeSchema.optional(),
  category: questionCategorySchema.optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/* ────────────────────────── Foydalanuvchi hisobotlari ────────────────────────── */

export const reportTargetTypeSchema = z.enum(["character", "question", "opening", "round"]);
export const reportReasonSchema = z.enum([
  "wrongImage",
  "wrongQuestion",
  "wrongAnswer",
  "audioIssue",
  "other",
]);

export const createReportSchema = z.object({
  targetType: reportTargetTypeSchema,
  targetId: z.string().trim().min(1, "Nishon ID bo‘sh bo‘lmasin").max(160, "Nishon ID juda uzun"),
  reason: reportReasonSchema,
  details: z
    .string()
    .trim()
    .max(500, "Qo‘shimcha ma’lumot juda uzun")
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export const adminReportQuerySchema = z.object({
  status: z.enum(["all", "open", "resolved", "dismissed"]).default("open"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const updateReportSchema = z.object({
  status: z.enum(["open", "resolved", "dismissed"]),
});
