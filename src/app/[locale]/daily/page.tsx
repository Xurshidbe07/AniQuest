import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalendarDays } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDailyStatus } from "@/lib/daily/status";
import { Badge } from "@/components/ui/badge";
import { DailyPlay } from "@/components/game/daily-play";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "daily" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function DailyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const [user, t, nav] = await Promise.all([
    getCurrentUser(),
    getTranslations("daily"),
    getTranslations("nav"),
  ]);
  const status = await getDailyStatus(user?.id ?? null, locale);

  return (
    <div>
      <section className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
        <Badge variant="brand" className="gap-1.5 px-3 py-1">
          <CalendarDays className="size-3.5" />
          {nav("daily")}
        </Badge>
        <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {t("title")}
        </h1>
        <p className="pretty mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("subtitle")}
        </p>
      </section>

      <DailyPlay initialStatus={status} loggedIn={Boolean(user)} />
    </div>
  );
}
