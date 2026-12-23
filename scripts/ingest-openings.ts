/**
 * Openinglar ingestiyasi (9-bosqich).
 *
 * Manba: AnimeThemes API (https://api.animethemes.moe) — mashhur animelar uchun
 * opening qo‘shig‘ini topib, 15 soniyalik MP3 parcha tayyorlaydi (ffmpeg).
 *
 * Agar AnimeThemes vaqtincha ishlamasa (503 va h.k.) yoki --source local berilsa,
 * ffmpeg orqali har bir anime uchun noyob sintetik demo-parcha yaratiladi.
 * Bu — lokal/dev fallback; productionda API tiklangach `--force` bilan qayta yugurtiriladi.
 *
 *   npm run ingest:openings                 — 30 ta anime (auto: AnimeThemes → sintetik)
 *   npm run ingest:openings -- --limit 50   — 50 ta
 *   npm run ingest:openings -- --source local --force
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import ffmpegStatic from "ffmpeg-static";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { prisma } from "../src/lib/db/prisma";

const execFileAsync = promisify(execFile);
const FFMPEG = ffmpegStatic || "ffmpeg";
const AUDIO_DIR = path.join(process.cwd(), ".local", "audio", "openings");
const TMP_DIR = path.join(process.cwd(), ".local", "audio", "tmp");
const CLIP_SECONDS = 15;
const THEMES_API = "https://api.animethemes.moe";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index >= 0) return process.argv[index + 1];
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}
const FLAGS = new Set(process.argv.filter((arg) => arg.startsWith("--")));
const FORCE = FLAGS.has("--force");
const LIMIT = Math.min(60, Math.max(1, Number.parseInt(argValue("--limit") ?? "30", 10) || 30));
const SOURCE = (argValue("--source") ?? "auto").toLowerCase();

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID?.trim() ?? "";
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID?.trim() ?? "";
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
const R2_BUCKET = process.env.R2_BUCKET?.trim() ?? "";
const R2_ENABLED = Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET);

function r2Client(): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });
}

async function storeAudio(keyHash: string, filePath: string): Promise<string> {
  const file = `openings/${keyHash}.mp3`;
  if (R2_ENABLED) {
    const body = await readFile(filePath);
    await r2Client().send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: file,
        Body: body,
        ContentType: "audio/mpeg",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return `r2:${keyHash}.mp3`;
  }
  return `local:${keyHash}.mp3`;
}

/* ────────────────────────── AnimeThemes ────────────────────────── */

type ThemesOpening = {
  themeId: number;
  songTitle: string | null;
  artist: string | null;
  sourceUrl: string | null;
  mediaUrl: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url: string, attempts = 2): Promise<unknown> {
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "AnimeQuiz/1.1 (+ingest)" },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()) as unknown;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(600 * attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AnimeThemes so‘rovi muvaffaqiyatsiz");
}

async function probeAnimeThemes(): Promise<{ ok: boolean; detail: string }> {
  try {
    await fetchJson(`${THEMES_API}/anime?page%5Bsize%5D=1`, 1);
    return { ok: true, detail: "ulandi" };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : "xato" };
  }
}

function normalizeTitle(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function findThemesOpening(animeTitle: string): Promise<ThemesOpening | null> {
  const url = `${THEMES_API}/anime?filter%5Bsearch%5D=${encodeURIComponent(animeTitle)}&include=animethemes.animethemeentries.videos,animethemes.song&page%5Bsize%5D=3`;
  const payload = await fetchJson(url);
  const root = asRecord(payload);
  const data = root && Array.isArray(root.anime) ? root.anime : [];
  const target = normalizeTitle(animeTitle);
  for (const rawAnime of data) {
    const anime = asRecord(rawAnime);
    if (!anime) continue;
    const names = [anime.name, anime.title].filter((item): item is string => typeof item === "string");
    if (!names.some((name) => normalizeTitle(name) === target)) continue;

    const themes = Array.isArray(anime.animethemes) ? anime.animethemes : [];
    for (const rawTheme of themes) {
      const theme = asRecord(rawTheme);
      if (!theme || theme.type !== "OP") continue;
      const song = asRecord(theme.song);
      const entries = Array.isArray(theme.animethemeentries) ? theme.animethemeentries : [];
      for (const rawEntry of entries) {
        const entry = asRecord(rawEntry);
        const videos = entry && Array.isArray(entry.videos) ? entry.videos : [];
        for (const rawVideo of videos) {
          const video = asRecord(rawVideo);
          if (video && typeof video.link === "string" && /^https?:\/\//.test(video.link)) {
            const artists = song && Array.isArray(song.artists) ? song.artists : [];
            const artistNames = artists
              .map((item) => {
                const artist = asRecord(item);
                const artistInfo = artist ? asRecord(artist.artist) : null;
                return artistInfo && typeof artistInfo.name === "string" ? artistInfo.name : null;
              })
              .filter((item): item is string => Boolean(item));
            return {
              themeId: typeof theme.id === "number" ? theme.id : 0,
              songTitle: song && typeof song.title === "string" ? song.title : null,
              artist: artistNames.length > 0 ? artistNames.join(", ") : null,
              sourceUrl: typeof theme.slug === "string" ? `${THEMES_API}/animetheme/${theme.slug}` : null,
              mediaUrl: video.link,
            };
          }
        }
      }
    }
  }
  return null;
}

async function renderClip(theme: ThemesOpening, keyHash: string): Promise<string> {
  await mkdir(TMP_DIR, { recursive: true });
  const sourcePath = path.join(TMP_DIR, `${keyHash}.source`);
  const outputPath = path.join(AUDIO_DIR, `${keyHash}.mp3`);
  const response = await fetch(theme.mediaUrl, {
    headers: { "User-Agent": "AnimeQuiz/1.1 (+ingest)" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`Media yuklab bo‘lmadi: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 20_000) throw new Error("Media fayl juda kichik");
  await writeFile(sourcePath, bytes);
  try {
    // Openingdan 15 soniyalik parchani MP3 ga o‘giramiz (audio-only, 96 kbps).
    await execFileAsync(FFMPEG, [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-ss",
      "12",
      "-i",
      sourcePath,
      "-t",
      String(CLIP_SECONDS),
      "-vn",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "96k",
      outputPath,
    ]);
  } finally {
    await rm(sourcePath, { force: true });
  }
  return outputPath;
}

/* ────────────────────────── Sintetik fallback ────────────────────────── */

async function renderSyntheticClip(seedHash: string, outputPath: string): Promise<void> {
  const bytes = Buffer.from(seedHash, "hex");
  const base = 220 + ((bytes[0] ?? 0) % 24) * 12;
  const fifth = Math.round(base * 1.5);
  const beat = 1.2 + ((bytes[1] ?? 0) % 20) * 0.11;
  const mix = (0.3 + ((bytes[2] ?? 0) % 5) * 0.05).toFixed(2);
  const expr = `0.18*sin(2*PI*${base}*t)*(0.7+0.3*sin(2*PI*${beat.toFixed(2)}*t))+${mix}*0.35*sin(2*PI*${fifth}*t)+0.06*sin(2*PI*${(base * 2).toFixed(0)}*t)`;
  await execFileAsync(FFMPEG, [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    `aevalsrc=${expr}:s=44100:d=${CLIP_SECONDS}`,
    "-af",
    "afade=t=in:st=0:d=0.25,afade=t=out:st=14.1:d=0.9",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "96k",
    "-t",
    String(CLIP_SECONDS),
    outputPath,
  ]);
}

/* ────────────────────────── Asosiy oqim ────────────────────────── */

async function main() {
  await mkdir(AUDIO_DIR, { recursive: true });
  const anime = await prisma.anime.findMany({
    orderBy: [{ popularity: "desc" }, { id: "asc" }],
    take: LIMIT,
    select: { id: true, titleRomaji: true, titleEnglish: true },
  });
  if (anime.length === 0) throw new Error("DB da anime yo‘q. Avval `npm run ingest`.");

  let themesAvailable = false;
  if (SOURCE !== "local") {
    const probe = await probeAnimeThemes();
    themesAvailable = probe.ok;
    console.log(
      themesAvailable
        ? `AnimeThemes API: ${probe.detail}`
        : `AnimeThemes API mavjud emas (${probe.detail}) — sintetik ffmpeg fallback ishlatiladi.`,
    );
  } else {
    console.log("--source local: sintetik ffmpeg rejimi.");
  }

  let ready = 0;
  let fromThemes = 0;
  let synthetic = 0;
  let skipped = 0;
  let updated = 0;

  for (const item of anime) {
    const keyHash = createHash("sha256").update(`opening:${item.id}`).digest("hex").slice(0, 24);
    const existing = await prisma.opening.findFirst({
      where: { animeId: item.id, status: "ready" },
      select: { id: true, clipKey: true, source: true },
    });
    if (existing && !FORCE) {
      skipped++;
      continue;
    }

    const title = item.titleEnglish?.trim() || item.titleRomaji;
    let theme: ThemesOpening | null = null;
    if (themesAvailable && SOURCE !== "local") {
      try {
        theme = await findThemesOpening(title);
      } catch (error) {
        console.warn(`  ! AnimeThemes qidiruvi xatosi (${title}):`, error instanceof Error ? error.message : error);
      }
    }

    let clipKey: string;
    let data: {
      themeSlug: string;
      songTitle: string | null;
      artist: string | null;
      source: string;
      sourceUrl: string | null;
      audioUrl: null;
      status: "ready";
    };

    if (theme) {
      try {
        const outputPath = await renderClip(theme, keyHash);
        clipKey = await storeAudio(keyHash, outputPath);
        fromThemes++;
        data = {
          themeSlug: `themes-${theme.themeId || keyHash.slice(0, 8)}`,
          songTitle: theme.songTitle,
          artist: theme.artist,
          source: "AnimeThemes",
          sourceUrl: theme.sourceUrl,
          audioUrl: null,
          status: "ready",
        };
      } catch (error) {
        console.warn(`  ! AnimeThemes parchasi tayyorlanmadi (${title}):`, error instanceof Error ? error.message : error);
        theme = null;
        clipKey = "";
        data = { themeSlug: "", songTitle: null, artist: null, source: "", sourceUrl: null, audioUrl: null, status: "ready" };
      }
    } else {
      clipKey = "";
      data = { themeSlug: "", songTitle: null, artist: null, source: "", sourceUrl: null, audioUrl: null, status: "ready" };
    }

    if (!theme) {
      const outputPath = path.join(AUDIO_DIR, `${keyHash}.mp3`);
      await renderSyntheticClip(keyHash, outputPath);
      clipKey = await storeAudio(keyHash, outputPath);
      synthetic++;
      data = {
        themeSlug: "local-demo-1",
        songTitle: "Original demo theme",
        artist: "Anime Quiz synth",
        source: "local-synthetic",
        sourceUrl: null,
        audioUrl: null,
        status: "ready",
      };
    }

    await prisma.opening.upsert({
      where: { animeId_themeSlug: { animeId: item.id, themeSlug: data.themeSlug } },
      update: {
        clipKey,
        songTitle: data.songTitle,
        artist: data.artist,
        source: data.source,
        sourceUrl: data.sourceUrl,
        status: "ready",
      },
      create: {
        animeId: item.id,
        themeSlug: data.themeSlug,
        clipKey,
        songTitle: data.songTitle,
        artist: data.artist,
        source: data.source,
        sourceUrl: data.sourceUrl,
        status: "ready",
      },
    });
    updated++;
    ready++;
  }

  console.log(
    JSON.stringify({
      requested: anime.length,
      processed: updated,
      ready,
      fromThemes,
      synthetic,
      skippedExisting: skipped,
      storage: R2_ENABLED ? "r2" : "local",
      note: synthetic > 0 ? "Sintetik fallback ishlatildi (AnimeThemes mavjud emas)" : undefined,
    }),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
