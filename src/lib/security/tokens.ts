import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HMAC-SHA256 imzolangan tokenlar (rasm, audio, ulashish kartochkalari).
 * Format: base64url(payload) + "." + base64url(imzo).
 */

function getSecret(secret?: string): string {
  return (
    secret ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "anime-quiz-dev-secret-change-me-in-production-0000"
  );
}

function sign(data: string, secret?: string): string {
  return createHmac("sha256", getSecret(secret)).update(data).digest("base64url");
}

export function signToken(payload: Record<string, unknown>, ttlSeconds: number, secret?: string): string {
  const body = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded, secret)}`;
}

export function verifyToken<T extends { exp?: number }>(token: string, secret?: string): T | null {
  if (!token || token.length > 4096) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = sign(encoded, secret);
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) return null;
  if (!timingSafeEqual(providedBuffer, expectedBuffer)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
