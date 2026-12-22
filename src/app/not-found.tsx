import Link from "next/link";

export default function RootNotFound() {
  return (
    <html lang="uz">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 48%, #831843 100%)",
          color: "#ffffff",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <main style={{ padding: "48px 24px", textAlign: "center", maxWidth: 560 }}>
          <p style={{ margin: 0, fontSize: 96, fontWeight: 800, lineHeight: 1 }}>404</p>
          <h1 style={{ margin: "16px 0 8px", fontSize: 28 }}>Sahifa topilmadi</h1>
          <p style={{ margin: 0, opacity: 0.8, fontSize: 18 }}>Страница не найдена · Page not found</p>
          <div style={{ marginTop: 28, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href="/"
              style={{
                display: "inline-block",
                padding: "12px 22px",
                borderRadius: 12,
                background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                color: "#ffffff",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Bosh sahifa
            </Link>
            <Link
              href="/leaderboard"
              style={{
                display: "inline-block",
                padding: "12px 22px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.4)",
                color: "#ffffff",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Leaderboard
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
