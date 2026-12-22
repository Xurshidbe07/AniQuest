import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Trophy } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getLeaderboard } from "@/lib/leaderboard/service";
import type { LeaderboardScope } from "@/lib/leaderboard/types";
import { Badge } from "@/components/ui/badge";
import { LeaderboardClient } from "@/components/game/leaderboard-client";

export const dynamic = "force-dynamic";

function parseScope(raw: string | string[] | undefined): LeaderboardScope {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === "daily" || value === "weekly" || value === "all" ? value : "all";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "leaderboard" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function LeaderboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ scope?: string | string[] }>;
}) {
  const [{ locale: rawLocale }, query] = await Promise.all([params, searchParams]);
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const scope = parseScope(query.scope);
  const [user, t, nav] = await Promise.all([
    getCurrentUser(),
    getTranslations("leaderboard"),
    getTranslations("nav"),
  ]);
  const data = await getLeaderboard({ scope, limit: 50, userId: user?.id ?? null });

  return (
    <div>
      <section className="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
        <Badge variant="brand" className="gap-1.5 px-3 py-1">
          <Trophy className="size-3.5" />
          {nav("leaderboard")}
        </Badge>
        <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {t("title")}
        </h1>
        <p className="pretty mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("subtitle")}
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-4 pt-6 pb-14 sm:px-6 lg:px-8">
        <LeaderboardClient
          initialData={data}
          initialScope={scope}
          loggedIn={Boolean(user)}
        />
      </section>
    </div>
  );
}
