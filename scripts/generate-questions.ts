/**
 * Trivia savollar bankini generatsiya qilish va DB ga yozish (6-bosqich).
 *
 *   npm run questions:generate             — mavjudlarini saqlab, yangilarini qo‘shadi
 *   npm run questions:generate -- --force  — mavjud avto-savollarni qayta yozadi (status saqlanadi)
 *   npm run questions:generate -- --reset  — barcha generator/curated savollarni o‘chirib qaytadan yozadi
 *   npm run questions:generate -- --dry    — DB ga yozmasdan hisobot chiqaradi
 *
 * Manba: AniList metama’lumotlari (anime: yil, studiya, janr, format, epizodlar;
 * qahramonlar) + qo‘lda yozilgan musiqa va syujet (lore) savollari.
 */
import "dotenv/config";
import type { AppLocale, Prisma } from "@prisma/client";
import { prisma } from "../src/lib/db/prisma";
import { CURATED_PLOTS, CURATED_SONGS } from "../src/lib/trivia/curated";
import { buildLoreQuestions, LORE_BANK } from "../src/lib/trivia/lore";
import {
  TRIVIA_LOCALES,
  expandForLocale,
  generateTriviaQuestions,
  type TriviaLocaleCode,
} from "../src/lib/trivia/templates";

const flags = new Set(process.argv.slice(2));
const FORCE = flags.has("--force");
const RESET = flags.has("--reset");
const DRY = flags.has("--dry");

type SeedRow = ReturnType<typeof expandForLocale>[number];

function countsBy<T extends string | number>(rows: SeedRow[], pick: (row: SeedRow) => T) {
  const map = new Map<T, number>();
  for (const row of rows) map.set(pick(row), (map.get(pick(row)) ?? 0) + 1);
  return Object.fromEntries([...map.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
}

async function main() {
  const [anime, characters, existing] = await Promise.all([
    prisma.anime.findMany({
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
    }),
    prisma.character.findMany({
      orderBy: [{ popularity: "desc" }, { id: "asc" }],
      select: { id: true, nameFull: true, animeId: true, popularity: true },
    }),
    prisma.question.findMany({
      where: {
        OR: [
          { dedupeKey: { startsWith: "gen:" } },
          { dedupeKey: { startsWith: "music:" } },
          { dedupeKey: { startsWith: "plot:" } },
          { dedupeKey: { startsWith: "lore:" } },
        ],
      },
      select: { dedupeKey: true },
    }),
  ]);

  const lore = buildLoreQuestions(anime, LORE_BANK);
  const generated = [
    ...generateTriviaQuestions({
      anime,
      characters,
      curatedSongs: CURATED_SONGS,
      curatedPlots: CURATED_PLOTS,
    }),
    ...lore,
  ];

  const perAnime = new Map<string, number>();
  for (const question of generated) {
    if (!question.animeId) continue;
    perAnime.set(question.animeId, (perAnime.get(question.animeId) ?? 0) + 1);
  }
  const perAnimeCounts = [...perAnime.values()].sort((a, b) => a - b);
  const bucket = (min: number, max: number) =>
    [...perAnime.values()].filter((count) => count >= min && count <= max).length;
  console.log("Anime bo‘yicha savollar:");
  console.log(
    `  qamrab olingan anime: ${perAnime.size}/${anime.length}, min/median/max: ${perAnimeCounts[0] ?? 0}/${perAnimeCounts[Math.floor(perAnimeCounts.length / 2)] ?? 0}/${perAnimeCounts[perAnimeCounts.length - 1] ?? 0}`,
  );
  console.log(
    `  1-4: ${bucket(1, 4)}, 5-9: ${bucket(5, 9)}, 10-14: ${bucket(10, 14)}, 15+: ${bucket(15, Number.MAX_SAFE_INTEGER)}`,
  );

  const rows: SeedRow[] = TRIVIA_LOCALES.flatMap((locale) => expandForLocale(generated, locale));
  const existingKeys = new Set(existing.map((row) => row.dedupeKey).filter(Boolean));

  console.log(`Anime: ${anime.length}, qahramon: ${characters.length}`);
  console.log(`Savol matnlari (3 tilda): ${generated.length}`);
  const byTemplate = new Map<string, number>();
  for (const question of generated) {
    const parts = question.dedupeKeyBase.split(":");
    const prefix =
      parts[0] === "lore"
        ? "lore"
        : parts.length >= 2
          ? `${parts[0]}:${parts[1]}`
          : question.dedupeKeyBase;
    byTemplate.set(prefix, (byTemplate.get(prefix) ?? 0) + 1);
  }
  console.log("Shablonlar bo‘yicha:");
  for (const [key, count] of [...byTemplate.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${key}: ${count}`);
  }
  for (const locale of TRIVIA_LOCALES) {
    const locRows = rows.filter((row) => row.locale === locale);
    console.log(
      `  ${locale}: ${locRows.length} ta — kategoriya: ${JSON.stringify(countsBy(locRows, (r) => r.category))} qiyinlik: ${JSON.stringify(countsBy(locRows, (r) => r.difficulty))} manba: ${JSON.stringify(countsBy(locRows, (r) => r.source))}`,
    );
  }

  // Validatsiya: har savolda 4 ta noyob variant va aynan bitta to‘g‘ri javob.
  const invalid = rows.filter((row) => {
    if (row.options.length !== 4) return true;
    const texts = row.options.map((option) => option.text.trim().toLowerCase());
    if (new Set(texts).size !== 4) return true;
    return row.options.filter((option) => option.isCorrect).length !== 1;
  });
  if (invalid.length > 0) {
    console.error("Noto‘g‘ri savollar topildi:", invalid.slice(0, 5).map((row) => row.dedupeKey));
    throw new Error(`Validatsiyadan o‘tmadi: ${invalid.length} ta savol`);
  }

  if (DRY) {
    console.log("--dry: DB ga yozilmadi.");
    return;
  }

  if (RESET) {
    const removed = await prisma.question.deleteMany({
      where: {
        OR: [
          { source: "generator" },
          { source: "curated" },
          { dedupeKey: { startsWith: "gen:" } },
          { dedupeKey: { startsWith: "music:" } },
          { dedupeKey: { startsWith: "plot:" } },
          { dedupeKey: { startsWith: "lore:" } },
        ],
      },
    });
    existingKeys.clear();
    console.log(`--reset: ${removed.count} ta avto-savol o‘chirildi.`);
  }

  const toCreate = rows.filter((row) => FORCE || !existingKeys.has(row.dedupeKey));
  let created = 0;
  let updated = 0;
  const CHUNK = 60;

  for (let offset = 0; offset < toCreate.length; offset += CHUNK) {
    const chunk = toCreate.slice(offset, offset + CHUNK);
    await prisma.$transaction(
      chunk.map((row) => {
        const locale = row.locale as AppLocale;
        const isExisting = existingKeys.has(row.dedupeKey);
        const optionsCreate: Prisma.QuestionOptionCreateWithoutQuestionInput[] = row.options.map(
          (option) => ({
            text: option.text,
            isCorrect: option.isCorrect,
            sortOrder: option.sortOrder,
          }),
        );
        if (isExisting) {
          return prisma.question.update({
            where: { dedupeKey: row.dedupeKey },
            data: {
              category: row.category,
              difficulty: row.difficulty,
              text: row.text,
              explanation: row.explanation,
              animeId: row.animeId,
              locale,
              source: row.source,
              options: { deleteMany: {}, create: optionsCreate },
            },
          });
        }
        return prisma.question.create({
          data: {
            dedupeKey: row.dedupeKey,
            category: row.category,
            difficulty: row.difficulty,
            text: row.text,
            explanation: row.explanation,
            animeId: row.animeId,
            locale,
            status: "approved",
            source: row.source,
            options: { create: optionsCreate },
          },
        });
      }),
    );
    for (const row of chunk) {
      if (existingKeys.has(row.dedupeKey)) updated++;
      else created++;
    }
    process.stdout.write(
      `\r  Yozilmoqda: ${Math.min(offset + CHUNK, toCreate.length)}/${toCreate.length}`,
    );
  }
  if (toCreate.length > 0) process.stdout.write("\n");
  console.log(`Yangi: ${created}, yangilangan: ${updated}, o‘zgartirilmagan: ${rows.length - toCreate.length}`);

  const summary = await prisma.question.groupBy({
    by: ["locale", "status"],
    _count: { _all: true },
    orderBy: [{ locale: "asc" }, { status: "asc" }],
  });
  console.log("DB holati (locale, status, soni):");
  for (const row of summary) {
    console.log(`  ${row.locale as TriviaLocaleCode} / ${row.status}: ${row._count._all}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
