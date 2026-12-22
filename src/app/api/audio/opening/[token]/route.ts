import { NextResponse } from "next/server";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { prisma } from "@/lib/db/prisma";
import { verifyToken } from "@/lib/security/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AudioTokenPayload = { t: "aud"; oid: string; sec: number; exp: number };

function audioSecret(): string | undefined {
  return process.env.OPENING_SIGNING_SECRET || undefined;
}

function parseRange(header: string | null, size: number): { start: number; end: number } | null | "invalid" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return "invalid";
  const startRaw = match[1] ?? "";
  const endRaw = match[2] ?? "";
  if (!startRaw && !endRaw) return "invalid";
  let start: number;
  let end: number;
  if (!startRaw) {
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw ? Number(endRaw) : size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return "invalid";
  return { start, end: Math.min(end, size - 1) };
}

async function presignR2(key: string, ttlSec: number): Promise<string | null> {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: `openings/${key}` }), {
    expiresIn: Math.min(3600, Math.max(30, ttlSec)),
  });
}

/**
 * Imzolangan audio parcha: URL token ichida faqat opening ID va soniya bor —
 * anime nomi, fayl nomi yoki tashqi manba havolasi klientga ko‘rinmaydi.
 */
export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token: rawToken } = await context.params;
  let token: string;
  try {
    token = decodeURIComponent(rawToken);
  } catch {
    token = rawToken;
  }
  const payload = verifyToken<AudioTokenPayload>(token, audioSecret());
  if (!payload || payload.t !== "aud" || typeof payload.oid !== "string") {
    return NextResponse.json({ error: { code: "forbidden", message: "Audio token yaroqsiz" } }, { status: 403 });
  }

  const opening = await prisma.opening.findUnique({
    where: { id: payload.oid },
    select: { id: true, status: true, clipKey: true, audioUrl: true },
  });
  if (!opening || opening.status !== "ready") {
    return NextResponse.json({ error: { code: "notFound", message: "Opening topilmadi" } }, { status: 404 });
  }

  const clipKey = opening.clipKey ?? "";

  if (clipKey.startsWith("r2:")) {
    const keyName = path.basename(clipKey.slice(3));
    const signed = await presignR2(keyName, 120).catch(() => null);
    if (!signed) {
      return NextResponse.json({ error: { code: "notFound", message: "Audio mavjud emas" } }, { status: 404 });
    }
    return new NextResponse(null, {
      status: 302,
      headers: { Location: signed, "Cache-Control": "private, no-store" },
    });
  }

  if (clipKey.startsWith("local:")) {
    const fileName = path.basename(clipKey.slice(6));
    if (!/^[a-f0-9]{8,64}\.mp3$/i.test(fileName)) {
      return NextResponse.json({ error: { code: "notFound", message: "Audio mavjud emas" } }, { status: 404 });
    }
    const filePath = path.join(process.cwd(), ".local", "audio", "openings", fileName);
    try {
      const info = await stat(filePath);
      const range = parseRange(request.headers.get("range"), info.size);
      if (range === "invalid") {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${info.size}`, "Accept-Ranges": "bytes" },
        });
      }
      const buffer = await readFile(filePath);
      const baseHeaders: Record<string, string> = {
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=1800",
        "X-Content-Type-Options": "nosniff",
      };
      if (range) {
        const chunk = buffer.subarray(range.start, range.end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            ...baseHeaders,
            "Content-Length": String(chunk.length),
            "Content-Range": `bytes ${range.start}-${range.end}/${info.size}`,
          },
        });
      }
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: { ...baseHeaders, "Content-Length": String(buffer.length) },
      });
    } catch {
      return NextResponse.json({ error: { code: "notFound", message: "Audio fayl topilmadi" } }, { status: 404 });
    }
  }

  // Tashqi manba (masalan AnimeThemes CDN) — proxy orqali uzatamiz, manba URL klientga chiqmaydi.
  if (opening.audioUrl && /^https?:\/\//.test(opening.audioUrl)) {
    try {
      const upstream = await fetch(opening.audioUrl, {
        headers: request.headers.get("range") ? { Range: request.headers.get("range") ?? "" } : undefined,
        signal: AbortSignal.timeout(15_000),
      });
      if (!upstream.ok && upstream.status !== 206) throw new Error(`HTTP ${upstream.status}`);
      const headers: Record<string, string> = {
        "Content-Type": upstream.headers.get("content-type") ?? "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=1800",
      };
      const len = upstream.headers.get("content-length");
      const rangeHeader = upstream.headers.get("content-range");
      if (len) headers["Content-Length"] = len;
      if (rangeHeader) headers["Content-Range"] = rangeHeader;
      return new NextResponse(upstream.body, { status: upstream.status, headers });
    } catch {
      return NextResponse.json({ error: { code: "notFound", message: "Audio mavjud emas" } }, { status: 404 });
    }
  }

  return NextResponse.json({ error: { code: "notFound", message: "Audio sozlanmagan" } }, { status: 404 });
}
