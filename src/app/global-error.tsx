"use client";

import * as React from "react";
import { captureException } from "@/lib/monitoring";

/**
 * Ildiz darajasidagi xatolik chegarasi. Locale layout ishlamay qolgan holatda ham
 * ko‘rsatiladi, shuning uchun matn uch tilda statik beriladi (next-intl provayderi mavjud emas).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    void captureException(error, { digest: error.digest, boundary: "global" });
  }, [error]);

  return (
    <html lang="uz">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0b1117",
          color: "#f1f5f9",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: 520, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: "0 0 12px" }}>
            Kutilmagan xatolik yuz berdi
          </h1>
          <p style={{ margin: "0 0 6px", opacity: 0.85 }}>
            Произошла непредвиденная ошибка. Перезагрузите страницу.
          </p>
          <p style={{ margin: "0 0 22px", opacity: 0.85 }}>
            Something went wrong. Please reload the page.
          </p>
          {error.digest ? (
            <p style={{ margin: "0 0 18px", fontSize: 12, opacity: 0.6, fontFamily: "monospace" }}>
              ID: {error.digest}
            </p>
          ) : null}
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                padding: "10px 18px",
                borderRadius: 12,
                border: "none",
                background: "linear-gradient(90deg,#dc2626,#0f766e)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Qayta urinish / Повторить / Retry
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-error alohida hujjat; to‘liq reload kerak */}
            <a
              href="/"
              style={{
                padding: "10px 18px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.25)",
                color: "#f1f5f9",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Bosh sahifa / Главная / Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
