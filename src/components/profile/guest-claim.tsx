"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { clearGuestSessions, getGuestSessionIds } from "@/lib/client/guest-storage";

/**
 * Mehmon sifatida yakunlangan sessiyalarni profilga biriktiradi.
 * Login’dan keyin /profile sahifasida bir marta ishga tushadi.
 */
export function GuestClaim() {
  const t = useTranslations("profile");
  const router = useRouter();
  const startedRef = React.useRef(false);

  React.useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const ids = getGuestSessionIds();
    if (ids.length === 0) return;

    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/me/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionIds: ids.slice(-50) }),
        });
        if (!response.ok) return;
        const data = (await response.json()) as { claimed?: number };
        if (cancelled) return;
        clearGuestSessions(ids);
        if (typeof data.claimed === "number" && data.claimed > 0) {
          toast.success(t("claimed", { count: data.claimed }));
          router.refresh();
        }
      } catch {
        // Tarmoq xatosi — keyingi tashrifda qayta urinamiz.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, t]);

  return null;
}
