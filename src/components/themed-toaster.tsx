"use client";

import { Toaster } from "sonner";
import { useTheme } from "next-themes";

/** Sonner toasteri alohida chunk sifatida (dynamic import) yuklanadi — birinchi yuklanish JS ini kamaytiradi. */
export function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="top-center"
      richColors
      closeButton
      theme={resolvedTheme === "light" ? "light" : "dark"}
    />
  );
}
