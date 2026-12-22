"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ThemeProvider } from "next-themes";

// Sonner toasteri og‘irroq — hydrationdan keyin alohida chunk sifatida yuklanadi.
const ThemedToaster = dynamic(() => import("./themed-toaster").then((mod) => mod.ThemedToaster), {
  ssr: false,
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      {children}
      <ThemedToaster />
    </ThemeProvider>
  );
}
