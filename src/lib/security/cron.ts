import { timingSafeEqual } from "node:crypto";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** Vercel Cron yoki qo‘lda chaqiruv: Authorization: Bearer $CRON_SECRET. */
export function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? request.headers.get("Authorization");
  if (!header) return false;
  return safeEqual(header, `Bearer ${secret}`);
}
