"use client";

import Script from "next/script";

declare global {
  interface Window {
    posthog?: {
      init: (key: string, options: Record<string, unknown>) => void;
      capture: (event: string, properties?: Record<string, unknown>) => void;
    };
    plausible?: (event: string, options?: Record<string, unknown>) => void;
  }
}

const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim() || "";
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() || "";
const POSTHOG_HOST = (process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com").replace(/\/$/, "");

/**
 * Ixtiyoriy analitika: env o‘rnatilmagan bo‘lsa hech narsa yuklanmaydi.
 * - Plausible: NEXT_PUBLIC_PLAUSIBLE_DOMAIN
 * - PostHog:   NEXT_PUBLIC_POSTHOG_KEY (+ NEXT_PUBLIC_POSTHOG_HOST)
 */
export function Analytics() {
  if (!PLAUSIBLE_DOMAIN && !POSTHOG_KEY) return null;

  return (
    <>
      {PLAUSIBLE_DOMAIN ? (
        <Script
          defer
          data-domain={PLAUSIBLE_DOMAIN}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      ) : null}
      {POSTHOG_KEY ? (
        <Script
          id="posthog-array"
          src={`${POSTHOG_HOST}/static/array.js`}
          strategy="afterInteractive"
          onLoad={() => {
            try {
              window.posthog?.init(POSTHOG_KEY, {
                api_host: POSTHOG_HOST,
                person_profiles: "identified_only",
                capture_pageview: true,
              });
            } catch {
              // Analitika ishlamasa ham sahifa ishlashda davom etadi.
            }
          }}
        />
      ) : null}
    </>
  );
}

/** Ixtiyoriy hodisa kuzatuvi: Plausible yoki PostHog mavjud bo‘lsa yuboradi. */
export function trackEvent(name: string, properties?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    if (window.posthog) {
      window.posthog.capture(name, properties);
    } else if (window.plausible) {
      window.plausible(name, properties ? { props: properties } : undefined);
    }
  } catch {
    // e’tiborsiz
  }
}
