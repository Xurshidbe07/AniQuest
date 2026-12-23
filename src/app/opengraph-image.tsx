import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "AniQuest — anime bilimdoni bo‘lish vaqti";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Bosh sahifa uchun Open Graph rasmi (1200×630). */
export default function OpengraphImage() {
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
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              background: "linear-gradient(135deg, #dc2626, #0f766e)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            AQ
          </div>
          <div style={{ fontSize: 36, fontWeight: 700 }}>AniQuest</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 760 }}>
            <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05 }}>
              Qaysi anime olamida haqiqiy ekspertsan?
            </div>
            <div style={{ fontSize: 30, opacity: 0.86, lineHeight: 1.3 }}>
              Qahramonni top · Trivia · Opening · Kunlik challenge
            </div>
          </div>

          <div
            style={{
              width: 280,
              height: 340,
              borderRadius: 36,
              border: "3px solid rgba(255,255,255,0.28)",
              background: "rgba(255,255,255,0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 160,
                height: 160,
                borderRadius: 999,
                background: "rgba(255,255,255,0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 110,
                fontWeight: 800,
                color: "rgba(255,255,255,0.92)",
              }}
            >
              ?
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, opacity: 0.82 }}>
          <span>Bilimingizni sinang — ro‘yxatdan o‘tish shart emas</span>
          <span>aniquestuz.com</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
