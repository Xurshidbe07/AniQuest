import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyToken } from "@/lib/security/tokens";
import { getCharacterImage } from "@/lib/game/character-image";

export const runtime = "nodejs";

type ImageTokenPayload = { t: "img"; cid: string; lvl: number; exp: number };

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const payload = verifyToken<ImageTokenPayload>(decodeURIComponent(token));
  if (!payload || payload.t !== "img" || typeof payload.cid !== "string" || typeof payload.lvl !== "number") {
    return NextResponse.json({ error: { code: "forbidden", message: "Token yaroqsiz" } }, { status: 403 });
  }

  const character = await prisma.character.findUnique({
    where: { id: payload.cid },
    select: { id: true, imageUrl: true },
  });
  if (!character) {
    return NextResponse.json({ error: { code: "notFound", message: "Qahramon topilmadi" } }, { status: 404 });
  }

  const image = await getCharacterImage(character.id, character.imageUrl, payload.lvl);
  return new NextResponse(new Uint8Array(image.buffer), {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.buffer.length),
      "Cache-Control": "private, max-age=3600, immutable",
      "X-Content-Type-Options": "nosniff",
      "X-Image-Fallback": image.fallback ? "1" : "0",
    },
  });
}
