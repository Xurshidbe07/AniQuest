import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

/**
 * Qahramon rasmini serverda bosqichma-bosqich tayyorlash (spec 6.4).
 * 1-daraja: kuchli blur + yaqin zoom; 2: o‘rtacha; 3: yengil; 4: aniq rasm.
 * Natijalar diskka (.local/cache/images) va xotiraga keshlanadi.
 */

const IMAGE_SIZE = 600;

type LevelSpec = { fraction: number; sigma: number; focusY: number };

const LEVEL_SPECS: Record<number, LevelSpec> = {
  1: { fraction: 0.52, sigma: 16, focusY: 0.36 },
  2: { fraction: 0.68, sigma: 8, focusY: 0.4 },
  3: { fraction: 0.84, sigma: 3.2, focusY: 0.44 },
};

const memoryCache = new Map<string, Buffer>();
const MEMORY_CACHE_LIMIT = 96;

function resolveCacheDir(): string {
  if (process.env.IMAGE_CACHE_DIR) return process.env.IMAGE_CACHE_DIR;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "anime-quiz-images");
  return path.join(process.cwd(), ".local", "cache", "images");
}

function memorySet(key: string, buffer: Buffer) {
  if (memoryCache.size >= MEMORY_CACHE_LIMIT) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey) memoryCache.delete(firstKey);
  }
  memoryCache.set(key, buffer);
}

function allowedImageHost(hostname: string): boolean {
  return (
    hostname === "s4.anilist.co" ||
    hostname.endsWith(".anilist.co") ||
    hostname === "img.anili.st" ||
    hostname === "cdn.myanimelist.net"
  );
}

async function fetchSourceImage(imageUrl: string): Promise<Buffer> {
  const url = new URL(imageUrl);
  if (url.protocol !== "https:" || !allowedImageHost(url.hostname)) {
    throw new Error(`Rasm manbasi ruxsat etilmagan: ${url.hostname}`);
  }
  const response = await fetch(url, {
    headers: {
      "User-Agent": "AnimeQuiz/1.1 (character image cache)",
      Accept: "image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8",
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Rasm yuklanmadi: HTTP ${response.status}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength < 500) throw new Error("Rasm fayli bo‘sh");
  return Buffer.from(arrayBuffer);
}

async function renderLevels(source: Buffer, level: number): Promise<Buffer> {
  const base = await sharp(source)
    .rotate()
    .resize(IMAGE_SIZE, IMAGE_SIZE, { fit: "cover", position: "attention" })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  if (level >= 4) return base;

  const spec = LEVEL_SPECS[level] ?? LEVEL_SPECS[3];
  if (!spec) return base;

  const crop = Math.round(IMAGE_SIZE * spec.fraction);
  const left = Math.round((IMAGE_SIZE - crop) / 2);
  const top = Math.min(
    IMAGE_SIZE - crop,
    Math.max(0, Math.round(IMAGE_SIZE * spec.focusY - crop / 2)),
  );

  return sharp(base)
    .extract({ left, top, width: crop, height: crop })
    .resize(IMAGE_SIZE, IMAGE_SIZE, { fit: "cover" })
    .blur(spec.sigma)
    .jpeg({ quality: 76, mozjpeg: true })
    .toBuffer();
}

export async function placeholderImage(level: number): Promise<Buffer> {
  const blur = level >= 4 ? 0 : level === 1 ? 14 : level === 2 ? 7 : 2.5;
  const svg = `
    <svg width="${IMAGE_SIZE}" height="${IMAGE_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3b1d6e"/>
          <stop offset="50%" stop-color="#a21caf"/>
          <stop offset="100%" stop-color="#0e7490"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
      <circle cx="300" cy="245" r="105" fill="rgba(255,255,255,0.18)"/>
      <rect x="145" y="370" width="310" height="190" rx="95" fill="rgba(255,255,255,0.14)"/>
      <text x="300" y="330" text-anchor="middle" font-family="Arial, sans-serif" font-size="150" font-weight="700" fill="rgba(255,255,255,0.75)">?</text>
    </svg>`;
  let pipeline = sharp(Buffer.from(svg));
  if (blur > 0) pipeline = pipeline.blur(blur);
  return pipeline.jpeg({ quality: 78 }).toBuffer();
}

export type CharacterImageResult = { buffer: Buffer; contentType: "image/jpeg"; fallback: boolean };

/**
 * Qahramon rasmini berilgan darajada qaytaradi. Keshdan o‘qish → fetch → sharp → kesh.
 * Tashqi manba ishlamasa, neytral placeholder qaytariladi (o‘yin buzilmaydi).
 */
export async function getCharacterImage(
  characterId: string,
  sourceUrl: string | null | undefined,
  level: number,
): Promise<CharacterImageResult> {
  const safeLevel = Math.min(4, Math.max(1, Math.floor(level)));
  const safeId = characterId.replace(/[^a-zA-Z0-9_-]/g, "");
  const cacheKey = `${safeId}-l${safeLevel}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) return { buffer: cached, contentType: "image/jpeg", fallback: false };

  const dir = resolveCacheDir();
  const filePath = path.join(dir, `${cacheKey}.jpg`);
  try {
    const disk = await readFile(filePath);
    if (disk.length > 0) {
      memorySet(cacheKey, disk);
      return { buffer: disk, contentType: "image/jpeg", fallback: false };
    }
  } catch {
    // Keshda yo‘q — pastda yaratamiz.
  }

  if (!sourceUrl) {
    const placeholder = await placeholderImage(safeLevel);
    return { buffer: placeholder, contentType: "image/jpeg", fallback: true };
  }

  try {
    const source = await fetchSourceImage(sourceUrl);
    const buffer = await renderLevels(source, safeLevel);
    memorySet(cacheKey, buffer);
    try {
      await mkdir(dir, { recursive: true });
      await writeFile(filePath, buffer);
    } catch {
      // Faqat o‘qish uchun fayl tizimi (serverless) — xotira keshi yetarli.
    }
    return { buffer, contentType: "image/jpeg", fallback: false };
  } catch (error) {
    console.warn(`[character-image] ${safeId} l${safeLevel}:`, error instanceof Error ? error.message : error);
    const placeholder = await placeholderImage(safeLevel);
    return { buffer: placeholder, contentType: "image/jpeg", fallback: true };
  }
}
