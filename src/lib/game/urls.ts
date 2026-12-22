import { signToken } from "@/lib/security/tokens";

/** Rasm tokeni 2 soat amal qiladi; URL ichida qahramon nomi yoki ID ko‘rinmaydi. */
export const MEDIA_TOKEN_TTL_SEC = 2 * 60 * 60;

export function characterImageUrl(characterId: string, level: number): string {
  const safeLevel = Math.min(4, Math.max(1, Math.floor(level)));
  const token = signToken({ t: "img", cid: characterId, lvl: safeLevel }, MEDIA_TOKEN_TTL_SEC);
  return `/api/images/character/${token}`;
}

function audioSecret(): string | undefined {
  return process.env.OPENING_SIGNING_SECRET || undefined;
}

/** Audio URL faqat imzolangan token va soniyadan iborat — anime nomi yo‘q. */
export function openingAudioUrl(openingId: string, seconds: number): string {
  const token = signToken(
    { t: "aud", oid: openingId, sec: seconds },
    MEDIA_TOKEN_TTL_SEC,
    audioSecret(),
  );
  return `/api/audio/opening/${token}`;
}
