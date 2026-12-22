/**
 * Ildiz layout faqat `children` ni qaytaradi: haqiqiy `<html>`/`<body>` hujjati
 * `src/app/[locale]/layout.tsx` da render qilinadi (next-intl `[locale]` sxemasi).
 * Bu fayl root `not-found.tsx` ishlashi uchun kerak.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
