/**
 * Yengil monitoring qatlami (Sentry-ga mos Envelope API orqali).
 *
 * Agar `SENTRY_DSN` (server) yoki `NEXT_PUBLIC_SENTRY_DSN` (client) o‘rnatilgan bo‘lsa,
 * xatolar Sentry loyihasiga yuboriladi. Aks holda xato faqat konsolga yoziladi.
 * Bu @sentry/nextjs paketisiz ishlaydi — hech qanday qo‘shimcha bog‘liqlik talab qilmaydi.
 */

type SentryDsn = {
  publicKey: string;
  host: string;
  projectId: string;
  raw: string;
};

function parseDsn(raw: string | undefined): SentryDsn | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\//, "").split("/")[0];
    if (!publicKey || !projectId || !url.hostname) return null;
    return { publicKey, host: url.hostname, projectId, raw };
  } catch {
    return null;
  }
}

function resolveDsn(): SentryDsn | null {
  const raw = process.env.NEXT_PUBLIC_SENTRY_DSN ?? process.env.SENTRY_DSN;
  return parseDsn(raw);
}

function errorId(): string {
  try {
    return crypto.randomUUID().replace(/-/g, "");
  } catch {
    return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`.padEnd(32, "0").slice(0, 32);
  }
}

function serializeError(error: unknown): { type: string; value: string; stack?: string } {
  if (error instanceof Error) {
    return { type: error.name || "Error", value: error.message || "Unknown error", stack: error.stack };
  }
  if (typeof error === "string") return { type: "Error", value: error };
  try {
    return { type: "Error", value: JSON.stringify(error) };
  } catch {
    return { type: "Error", value: String(error) };
  }
}

/**
 * Xatoni kuzatuv tizimiga yuboradi. Hech qachon throw qilmaydi.
 */
export async function captureException(
  error: unknown,
  context: Record<string, unknown> = {},
): Promise<void> {
  const serialized = serializeError(error);
  if (typeof console !== "undefined") {
    console.error("[monitoring]", serialized.type, serialized.value, context);
  }

  const dsn = resolveDsn();
  if (!dsn || typeof fetch === "undefined") return;

  const eventId = errorId();
  const sentAt = new Date().toISOString();
  const event = {
    event_id: eventId,
    timestamp: Math.floor(Date.now() / 1000),
    platform: "javascript",
    level: "error",
    environment: process.env.NODE_ENV ?? "development",
    release: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.npm_package_version,
    exception: { values: [serialized] },
    extra: context,
    tags: { runtime: typeof window === "undefined" ? "server" : "client" },
  };
  const envelope = [
    JSON.stringify({ event_id: eventId, dsn: dsn.raw, sent_at: sentAt }),
    JSON.stringify({ type: "event", content_type: "application/json" }),
    JSON.stringify(event),
  ].join("\n");

  const url = `https://${dsn.host}/api/${dsn.projectId}/envelope/?sentry_key=${encodeURIComponent(dsn.publicKey)}&sentry_version=7&sentry_client=anime-quiz/1.0`;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope" },
      body: envelope,
      keepalive: true,
    });
  } catch {
    // Monitoring ishlamasa ham asosiy oqim davom etadi.
  }
}
