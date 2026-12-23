import { ImageResponse } from "next/og";
import { z } from "zod";
import { isValidDateString } from "@/lib/time";
import { normalizeDailyPattern } from "@/lib/daily/share";

export const runtime = "nodejs";

const paramsSchema = z.object({
  score: z.coerce.number().int().min(0).max(100000).optional(),
  streak: z.coerce.number().int().min(0).max(10000).optional(),
  pattern: z
    .string()
    .regex(/^[012]{1,15}$/)
    .optional(),
});

const COLORS: Record<"correct" | "wrong" | "empty", string> = {
  correct: "#22c55e",
  wrong: "#ef4444",
  empty: "#475569",
};

/** Kunlik natija uchun 1200×630 Open Graph kartochkasi (emoji o‘rniga rangli kataklar). */
export async function GET(request: Request, context: { params: Promise<{ date: string }> }) {
  const { date } = await context.params;
  if (!isValidDateString(date)) {
    return new Response("Not found", { status: 404 });
  }
  const url = new URL(request.url);
  const parsed = paramsSchema.safeParse({
    score: url.searchParams.get("score") ?? undefined,
    streak: url.searchParams.get("streak") ?? undefined,
    pattern: url.searchParams.get("pattern") ?? undefined,
  });
  if (!parsed.success) {
    return new Response("Invalid parameters", { status: 400 });
  }
  const score = parsed.data.score ?? 0;
  const streak = parsed.data.streak ?? 0;
  const cells =
    parsed.data.pattern !== undefined ? normalizeDailyPattern(parsed.data.pattern) : (["empty", "empty", "empty", "empty", "empty"] as const);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b1117 0%, #0f4c4c 52%, #7f1d1d 100%)",
          color: "white",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                background: "linear-gradient(135deg, #dc2626, #0f766e)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 30,
                fontWeight: 700,
              }}
            >
              AQ
            </div>
            <div style={{ fontSize: 34, fontWeight: 700 }}>AniQuest</div>
          </div>
          <div style={{ fontSize: 26, opacity: 0.85 }}>{`Daily Challenge · ${date}`}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontSize: 32, opacity: 0.82 }}>Kunlik challenge natijasi</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <span style={{ fontSize: 120, fontWeight: 800, lineHeight: 1 }}>{score}</span>
              <span style={{ fontSize: 42, opacity: 0.8 }}>ball</span>
            </div>
            <div style={{ display: "flex", gap: 14, fontSize: 30 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 22px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.14)",
                }}
              >
                {`Streak: ${streak} kun`}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 14 }}>
            {cells.map((cell, index) => (
              <div
                key={index}
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: 18,
                  background: COLORS[cell],
                  boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, opacity: 0.8 }}>
          <span>Sen ham sinab ko‘r!</span>
          <span>aniquestuz.com</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" },
    },
  );
}
