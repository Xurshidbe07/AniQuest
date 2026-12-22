/**
 * AniList ingestion skripti (spec 2-bosqich).
 *
 * Misol:
 *   npm run ingest -- --pages 20 --per-page 50 --characters-per-anime 8
 *   npm run ingest -- --from-snapshot
 *
 * Xususiyatlari:
 *  - sahifalarni .local/ingest/ ga keshlaydi (qayta ishga tushirishda tarmoqni tejaydi);
 *  - 429/5xx da kutib qayta urinadi (rate limit);
 *  - anime va qahramonlarni anilistId bo‘yicha upsert qiladi (dublikat yo‘q);
 *  - qiyinlikni global mashhurlik reytingidan avtomatik hisoblaydi;
 *  - yakunda data/anime.json va data/characters.json snapshotlarini yozadi.
 */
import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/db/prisma";
import {
  assignCharacterDifficulties,
  fetchAnimePage,
  type NormalizedAnime,
  type NormalizedCharacter,
  type NormalizedPage,
} from "../src/lib/ingest/anilist";

type CliArgs = Record<string, string | boolean>;

function parseArgs(argv: string[]): CliArgs {
  const result: CliArgs = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token?.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      result[key] = next;
      i++;
    } else {
      result[key] = true;
    }
  }
  return result;
}

function numberArg(value: string | boolean | undefined, fallback: number): number {
  if (typeof value !== "string") return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const args = parseArgs(process.argv.slice(2));
const fromSnapshot = args["from-snapshot"] === true;
const noCache = args["no-cache"] === true;
const pages = Math.max(1, numberArg(args.pages, 20));
const perPage = Math.min(50, Math.max(1, numberArg(args["per-page"], 50)));
const charactersPerAnime = Math.min(20, Math.max(1, numberArg(args["characters-per-anime"], 8)));
const delayMs = Math.max(0, numberArg(args.delay, 3200));
const cacheDir = path.join(".local", "ingest");
const dataDir = "data";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function readJson<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function loadAniListPages(): Promise<{
  anime: NormalizedAnime[];
  characters: NormalizedCharacter[];
}> {
  await mkdir(cacheDir, { recursive: true });
  const animeById = new Map<number, NormalizedAnime>();
  const charactersById = new Map<number, NormalizedCharacter>();

  const cachedPages = new Map<number, NormalizedPage>();
  // Avval keshlangan sahifalarni o‘qib, nechta sahifa borligini aniqlaymiz.
  for (let page = 1; page <= pages; page++) {
    const cacheFile = path.join(cacheDir, `page-${String(page).padStart(3, "0")}.json`);
    const cached = await readJson<NormalizedPage>(cacheFile);
    if (cached) cachedPages.set(page, cached);
  }

  // Keshda sahifa bo‘lmasa, oldingi sahifalar mavjud bo‘lsa davom etamiz.
  let lastAvailable = 0;
  for (let page = 1; page <= pages; page++) {
    if (cachedPages.has(page)) lastAvailable = page;
    else break;
  }

  const initialPage = lastAvailable > 0 ? lastAvailable + 1 : 1;
  if (initialPage > 1) {
    console.log(`↻ Keshdan ${lastAvailable} ta sahifa topildi, ${initialPage}-sahifadan davom etamiz.`);
  }

  for (let page = 1; page <= pages; page++) {
    let normalized = noCache ? undefined : cachedPages.get(page);

    if (!normalized) {
      if (page > 1) await sleep(delayMs);
      console.log(`→ AniList: ${page}/${pages}-sahifa (${perPage} anime) olinmoqda...`);
      normalized = await fetchAnimePage({
        page,
        perPage,
        charactersPerAnime,
        onRetry: ({ attempt, waitMs, reason }) => {
          console.log(`  ⏳ Qayta urinish ${attempt}: ${reason}. ${Math.round(waitMs / 1000)}s kutamiz...`);
        },
      });
      const cacheFile = path.join(cacheDir, `page-${String(page).padStart(3, "0")}.json`);
      await writeFile(cacheFile, JSON.stringify(normalized), "utf8");
    }

    for (const entry of normalized.anime) {
      if (!animeById.has(entry.anime.anilistId)) {
        animeById.set(entry.anime.anilistId, entry.anime);
      }
      for (const character of entry.characters) {
        // Bir qahramon bir nechta animeda uchrasa, eng mashhur animedagi yozuvni saqlaymiz
        // (sahifalar mashhurlik bo‘yicha kamayish tartibida keladi).
        if (!charactersById.has(character.anilistId)) {
          charactersById.set(character.anilistId, character);
        }
      }
    }
    console.log(
      `  ✓ Jami: ${animeById.size} anime, ${charactersById.size} noyob qahramon`,
    );

    if (!normalized.pageInfo.hasNextPage && page < pages) {
      console.log("AniList sahifalari tugadi.");
      break;
    }
  }

  return { anime: [...animeById.values()], characters: [...charactersById.values()] };
}

async function loadSnapshot(): Promise<{
  anime: NormalizedAnime[];
  characters: NormalizedCharacter[];
}> {
  const animeFile = await readJson<{ items: NormalizedAnime[] }>(path.join(dataDir, "anime.json"));
  const charFile = await readJson<{ items: NormalizedCharacter[] }>(
    path.join(dataDir, "characters.json"),
  );
  if (!animeFile || !charFile) {
    throw new Error("Snapshot topilmadi: avval `npm run ingest` ni ishga tushiring.");
  }
  console.log(
    `↻ Snapshot yuklandi: ${animeFile.items.length} anime, ${charFile.items.length} qahramon.`,
  );
  return { anime: animeFile.items, characters: charFile.items };
}

async function upsertData(
  animeList: NormalizedAnime[],
  characterList: NormalizedCharacter[],
): Promise<void> {
  console.log(`⇧ Upsert: ${animeList.length} anime, ${characterList.length} qahramon...`);

  const animeIdByAnilist = new Map<number, string>();
  let animeDone = 0;
  for (const anime of animeList) {
    const data = {
      titleRomaji: anime.titleRomaji,
      titleEnglish: anime.titleEnglish,
      titleNative: anime.titleNative,
      synonyms: anime.synonyms,
      coverUrl: anime.coverUrl,
      popularity: anime.popularity,
      year: anime.year,
      genres: anime.genres,
      studio: anime.studio,
      format: anime.format,
      episodes: anime.episodes,
      description: anime.description,
    };
    const row = await prisma.anime.upsert({
      where: { anilistId: anime.anilistId },
      update: data,
      create: { anilistId: anime.anilistId, ...data },
      select: { id: true },
    });
    animeIdByAnilist.set(anime.anilistId, row.id);
    animeDone++;
    if (animeDone % 100 === 0) console.log(`  anime: ${animeDone}/${animeList.length}`);
  }

  // Qiyinlikni barcha mavjud + yangi qahramonlar reytingidan hisoblaymiz.
  const existing = await prisma.character.findMany({
    select: {
      id: true,
      anilistId: true,
      popularity: true,
      difficulty: true,
      anime: { select: { popularity: true } },
    },
  });
  const rankingInput = new Map<
    number,
    { anilistId: number; popularity: number; animePopularity: number }
  >();
  for (const row of existing) {
    rankingInput.set(row.anilistId, {
      anilistId: row.anilistId,
      popularity: row.popularity,
      animePopularity: row.anime.popularity,
    });
  }
  for (const character of characterList) {
    rankingInput.set(character.anilistId, {
      anilistId: character.anilistId,
      popularity: character.popularity,
      animePopularity: character.animePopularity,
    });
  }
  const difficulties = assignCharacterDifficulties([...rankingInput.values()]);

  let charDone = 0;
  for (const character of characterList) {
    const animeId = animeIdByAnilist.get(character.animeAnilistId);
    if (!animeId) continue;
    const difficulty = difficulties.get(character.anilistId) ?? 3;
    const data = {
      animeId,
      nameFull: character.nameFull,
      nameNative: character.nameNative,
      altNames: character.altNames,
      imageUrl: character.imageUrl,
      popularity: character.popularity,
      difficulty,
      role: character.role,
    };
    await prisma.character.upsert({
      where: { anilistId: character.anilistId },
      update: data,
      create: { anilistId: character.anilistId, ...data },
    });
    charDone++;
    if (charDone % 500 === 0) console.log(`  qahramonlar: ${charDone}/${characterList.length}`);
  }

  // Yangi reyting tufayli o‘zgargan eski qahramonlar qiyinligini yangilaymiz.
  const updates: Prisma.PrismaPromise<unknown>[] = [];
  for (const row of existing) {
    const next = difficulties.get(row.anilistId);
    if (next && next !== row.difficulty) {
      updates.push(
        prisma.character.update({ where: { id: row.id }, data: { difficulty: next } }),
      );
    }
  }
  if (updates.length > 0) {
    for (let i = 0; i < updates.length; i += 100) {
      await prisma.$transaction(updates.slice(i, i + 100));
    }
    console.log(`  ↻ ${updates.length} qahramonning qiyinligi qayta hisoblandi.`);
  }
}

async function writeSnapshots(): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  const [animeRows, characterRows] = await Promise.all([
    prisma.anime.findMany({ orderBy: { popularity: "desc" } }),
    prisma.character.findMany({
      orderBy: { popularity: "desc" },
      include: { anime: { select: { anilistId: true, popularity: true } } },
    }),
  ]);

  const anime: NormalizedAnime[] = animeRows.map((row) => ({
    anilistId: row.anilistId,
    titleRomaji: row.titleRomaji,
    titleEnglish: row.titleEnglish,
    titleNative: row.titleNative,
    synonyms: row.synonyms,
    coverUrl: row.coverUrl,
    popularity: row.popularity,
    year: row.year,
    genres: row.genres,
    studio: row.studio,
    format: row.format,
    episodes: row.episodes,
    description: row.description,
  }));

  const characters: NormalizedCharacter[] = characterRows.map((row) => ({
    anilistId: row.anilistId,
    animeAnilistId: row.anime.anilistId,
    nameFull: row.nameFull,
    nameNative: row.nameNative,
    altNames: row.altNames,
    imageUrl: row.imageUrl,
    popularity: row.popularity,
    role: row.role,
    animePopularity: row.anime.popularity,
  }));

  await writeFile(
    path.join(dataDir, "anime.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), source: "AniList GraphQL API", items: anime }),
    "utf8",
  );
  await writeFile(
    path.join(dataDir, "characters.json"),
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      source: "AniList GraphQL API",
      items: characters,
    }),
    "utf8",
  );
  console.log(`💾 Snapshot: data/anime.json (${anime.length}), data/characters.json (${characters.length})`);
}

async function main() {
  const data = fromSnapshot ? await loadSnapshot() : await loadAniListPages();
  await upsertData(data.anime, data.characters);

  // Yakuniy statistikani bazadan olamiz.
  const [animeCount, characterCount, byDifficulty] = await Promise.all([
    prisma.anime.count(),
    prisma.character.count(),
    prisma.character.groupBy({ by: ["difficulty"], _count: { _all: true }, orderBy: { difficulty: "asc" } }),
  ]);
  console.log("\n📊 Bazadagi holat:");
  console.log(`  Anime: ${animeCount}`);
  console.log(`  Qahramonlar: ${characterCount}`);
  console.log(
    `  Qiyinlik: ${byDifficulty.map((row) => `${row.difficulty}=${row._count._all}`).join(", ")}`,
  );

  await writeSnapshots();
  console.log("✅ Ingestion yakunlandi.");
}

main()
  .catch((error) => {
    console.error("❌ Ingestion xatosi:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
