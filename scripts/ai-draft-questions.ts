/**
 * AI yordamida trivia savollarini qoralama (draft) sifatida yaratish (6-bosqich).
 *
 *   npm run questions:draft                 — har bir tilda 10 ta draft (jami 30)
 *   npm run questions:draft -- --count 5    — har bir tilda 5 ta
 *   npm run questions:draft -- --locale uz  — faqat bitta til
 *   npm run questions:draft -- --dry        — DB ga yozmasdan ko‘rsatish
 *
 * OPENAI_API_KEY berilgan bo‘lsa: OpenAI-mos /chat/completions API orqali anime
 * metama’lumotlari asosida savollar yozdiriladi (natija baribir draft — admin
 * tasdiqlamaguncha o‘yinga chiqmaydi).
 *
 * OPENAI_API_KEY bo‘sh bo‘lsa: deterministik metadata-generator (o‘yin bankida
 * hali ishlatilmagan, mashhurligi pastroq animelar asosida) draft savollar yaratadi.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "../src/lib/db/prisma";
import {
  TRIVIA_LOCALES,
  expandForLocale,
  generateTriviaQuestions,
  type GenAnime,
  type TriviaLocaleCode,
} from "../src/lib/trivia/templates";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index >= 0) return process.argv[index + 1];
  const prefixed = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return prefixed?.slice(name.length + 1);
}

const flags = new Set(process.argv.filter((arg) => arg.startsWith("--")));
const DRY = flags.has("--dry");
const COUNT = Math.min(25, Math.max(1, Number.parseInt(argValue("--count") ?? "10", 10) || 10));
const rawLocale = argValue("--locale");
const LOCALES: TriviaLocaleCode[] = rawLocale
  ? TRIVIA_LOCALES.filter((locale) => locale === rawLocale)
  : [...TRIVIA_LOCALES];
if (LOCALES.length === 0) {
  console.error(`Noto‘g‘ri --locale: ${rawLocale}. Mumkin: ${TRIVIA_LOCALES.join(", ")}`);
  process.exit(1);
}

const API_KEY = process.env.OPENAI_API_KEY?.trim() ?? "";
const MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
const BASE_URL = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");

const LOCALE_NAMES: Record<TriviaLocaleCode, string> = {
  uz: "Uzbek (Latin script)",
  ru: "Russian",
  en: "English",
};

type DraftRow = {
  dedupeKey: string;
  locale: TriviaLocaleCode;
  category: string;
  difficulty: number;
  text: string;
  explanation: string;
  animeId: string | null;
  options: Array<{ text: string; isCorrect: boolean; sortOrder: number }>;
  source: string;
};

/* ────────────────────────── LLM yo‘li ────────────────────────── */

const llmQuestionSchema = z.object({
  animeId: z.string().optional(),
  question: z.string().trim().min(8).max(500),
  explanation: z.string().trim().max(1000).default(""),
  difficulty: z.coerce.number().int().min(1).max(5).default(3),
  options: z
    .array(z.string().trim().min(1).max(200))
    .length(4),
  correctIndex: z.coerce.number().int().min(0).max(3),
});

const llmResponseSchema = z.object({
  questions: z.array(llmQuestionSchema).min(1),
});

const CATEGORIES = z.enum(["general", "characters", "studios", "music", "plot", "classics"]);

function parseJsonContent(content: string): unknown {
  const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function generateWithLlm(
  locale: TriviaLocaleCode,
  candidates: GenAnime[],
): Promise<DraftRow[] | null> {
  const catalog = candidates.map((item) => ({
    id: item.id,
    title: item.titleEnglish?.trim() || item.titleRomaji,
    year: item.year,
    studio: item.studio,
    format: item.format,
    episodes: item.episodes,
    genres: item.genres,
  }));

  const prompt = [
    `Write ${COUNT} original multiple-choice anime trivia questions in ${LOCALE_NAMES[locale]}.`,
    "Use ONLY the facts from the catalog below. Each question must have exactly 4 distinct options and exactly one correct option.",
    "Vary the topics: premiere year, studio, genres, format, episode count, characters (only if certain), and general anime knowledge grounded in the catalog.",
    "Return strict JSON: {\"questions\":[{\"animeId\":\"<catalog id>\",\"question\":\"...\",\"explanation\":\"...\",\"difficulty\":1-5,\"options\":[\"A\",\"B\",\"C\",\"D\"],\"correctIndex\":0-3}]}.",
    "Do not repeat questions. Keep options short. The explanation must justify the correct answer in the same language.",
    "",
    "Catalog:",
    JSON.stringify(catalog),
  ].join("\n");

  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are an expert anime quiz editor. You output only valid JSON and never invent facts that contradict the provided catalog.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(90_000),
  });

  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    console.warn(`LLM javobi xato (${response.status}): ${detail}`);
    return null;
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    console.warn("LLM bo‘sh javob qaytardi");
    return null;
  }

  const parsed = llmResponseSchema.safeParse(parseJsonContent(content));
  if (!parsed.success) {
    console.warn("LLM JSON formati validatsiyadan o‘tmadi:", parsed.error.issues[0]?.message);
    return null;
  }

  const catalogIds = new Set(candidates.map((item) => item.id));
  const rows: DraftRow[] = [];
  const seenQuestions = new Set<string>();
  for (const item of parsed.data.questions) {
    const normalizedOptions = item.options.map((option) => option.trim());
    if (new Set(normalizedOptions.map((option) => option.toLowerCase())).size !== 4) continue;
    const questionKey = item.question.toLowerCase();
    if (seenQuestions.has(questionKey)) continue;
    const correctText = normalizedOptions[item.correctIndex];
    if (!correctText) continue;
    seenQuestions.add(questionKey);
    const animeId = item.animeId && catalogIds.has(item.animeId) ? item.animeId : null;
    const hash = createHash("sha1").update(questionKey).digest("hex").slice(0, 16);
    rows.push({
      dedupeKey: `ai:llm:${locale}:${hash}`,
      locale,
      category: "general",
      difficulty: item.difficulty,
      text: item.question,
      explanation: item.explanation,
      animeId,
      source: "ai-draft",
      options: normalizedOptions.map((text, index) => ({
        text,
        isCorrect: index === item.correctIndex,
        sortOrder: index,
      })),
    });
    if (rows.length >= COUNT) break;
  }
  return rows;
}

/* ────────────────────────── Deterministik zaxira ────────────────────────── */

/** Asosiy bankda ishlatilmagan (mashhurligi pastroq) animelar asosida draft savollar. */
function generateFallbackRows(candidates: GenAnime[], locale: TriviaLocaleCode): DraftRow[] {
  const perTemplate = Math.max(1, Math.ceil(COUNT / 5));
  const generated = generateTriviaQuestions({
    anime: candidates,
    characters: [],
    limits: {
      year: perTemplate,
      studio: perTemplate,
      genre: perTemplate,
      format: perTemplate,
      episodes: perTemplate,
      decade: 0,
      characterAnime: 0,
      music: 0,
      plot: 0,
    },
  });
  const rows = expandForLocale(generated, locale).map((row) => ({
    dedupeKey: row.dedupeKey.replace(/^gen:/, "ai:"),
    locale,
    category: row.category,
    difficulty: row.difficulty,
    text: row.text,
    explanation: row.explanation,
    animeId: row.animeId,
    source: "generator",
    options: row.options,
  }));

  // Har bir shablondan navbatma-navbat olib, jami COUNT taga yetamiz.
  const groups = new Map<string, DraftRow[]>();
  for (const row of rows) {
    const kind = row.dedupeKey.split(":").slice(0, 2).join(":");
    const group = groups.get(kind) ?? [];
    group.push(row);
    groups.set(kind, group);
  }
  const picked: DraftRow[] = [];
  let added = true;
  while (picked.length < COUNT && added) {
    added = false;
    for (const group of groups.values()) {
      const next = group.shift();
      if (next && picked.length < COUNT) {
        picked.push(next);
        added = true;
      }
    }
  }
  return picked;
}

/* ────────────────────────── Asosiy oqim ────────────────────────── */

async function main() {
  const allAnime = await prisma.anime.findMany({
    orderBy: [{ popularity: "desc" }, { id: "asc" }],
    select: {
      id: true,
      titleRomaji: true,
      titleEnglish: true,
      year: true,
      studio: true,
      genres: true,
      format: true,
      episodes: true,
      popularity: true,
    },
  });
  if (allAnime.length === 0) {
    throw new Error("DB da anime yo‘q. Avval `npm run ingest` ni ishga tushiring.");
  }

  // Asosiy generator eng mashhur ~300 animeni qamraydi; draft uchun undan keyingi qism olinadi.
  const startIndex = allAnime.length > 300 ? 300 : 0;
  const candidates = allAnime.slice(startIndex, startIndex + 120);

  let usedLlm = false;
  if (API_KEY) {
    console.log(`AI rejimi: ${MODEL} (${BASE_URL})`);
  } else {
    console.log("OPENAI_API_KEY bo‘sh — deterministik metadata-generator zaxira rejimi ishlatiladi.");
  }

  const allRows: DraftRow[] = [];
  for (const locale of LOCALES) {
    let rows: DraftRow[] | null = null;
    if (API_KEY) {
      try {
        rows = await generateWithLlm(locale, candidates.slice(0, 60));
        if (rows && rows.length > 0) usedLlm = true;
        else rows = null;
      } catch (error) {
        console.warn(`LLM chaqiruvi muvaffaqiyatsiz (${locale}):`, error instanceof Error ? error.message : error);
        rows = null;
      }
    }
    if (!rows) rows = generateFallbackRows(candidates, locale);
    // Kategoriya ro‘yxatga mos bo‘lishi kafolatlanadi
    for (const row of rows) {
      if (!CATEGORIES.safeParse(row.category).success) row.category = "general";
    }
    allRows.push(...rows);
    console.log(`  ${locale}: ${rows.length} ta draft tayyor`);
  }

  console.log("\nNamuna:");
  for (const row of allRows.slice(0, 3)) {
    const correct = row.options.find((option) => option.isCorrect)?.text ?? "—";
    console.log(`  [${row.locale}/${row.category}/d${row.difficulty}] ${row.text}`);
    console.log(`     variantlar: ${row.options.map((option) => `${option.isCorrect ? "*" : ""}${option.text}`).join(" | ")}`);
    console.log(`     javob: ${correct} — ${row.explanation}`);
  }

  if (DRY) {
    console.log("\n--dry: DB ga yozilmadi.");
    return;
  }

  const keys = allRows.map((row) => row.dedupeKey);
  const already = new Set(
    (
      await prisma.question.findMany({
        where: { dedupeKey: { in: keys } },
        select: { dedupeKey: true },
      })
    )
      .map((row) => row.dedupeKey)
      .filter((key): key is string => Boolean(key)),
  );

  let created = 0;
  let skipped = 0;
  for (const row of allRows) {
    if (already.has(row.dedupeKey)) {
      skipped++;
      continue;
    }
    await prisma.question.create({
      data: {
        dedupeKey: row.dedupeKey,
        category: row.category as "general",
        difficulty: row.difficulty,
        text: row.text,
        explanation: row.explanation,
        animeId: row.animeId,
        locale: row.locale,
        status: "draft",
        source: row.source,
        options: { create: row.options },
      },
    });
    created++;
  }

  console.log(`\nYaratildi: ${created} ta draft, o‘tkazib yuborildi (mavjud): ${skipped} ta.`);
  console.log(`Rejim: ${usedLlm ? "LLM (OpenAI-mos API)" : "deterministik metadata-generator"}.`);
  console.log("Yangi savollar admin panelida «Tasdiqlash kutilmoqda» bo‘limida ko‘rinadi.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
