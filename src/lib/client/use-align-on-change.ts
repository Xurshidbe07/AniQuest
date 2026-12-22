"use client";

import * as React from "react";

/**
 * `key` har o‘zgarganda elementni sahifa tepasiga (sticky header ostiga) tekislaydi.
 * O‘yin paytida yangi raund boshlanganda taymer va savol ekrandan tashqarida
 * qolib ketmasligi uchun. Elementga `scroll-mt-*` klassi header balandligida beriladi.
 */
export function useAlignOnChange<T extends HTMLElement>(key: string | null) {
  const ref = React.useRef<T>(null);

  React.useEffect(() => {
    if (key !== null) ref.current?.scrollIntoView({ block: "start" });
  }, [key]);

  return ref;
}
