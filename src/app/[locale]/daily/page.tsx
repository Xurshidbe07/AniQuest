import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalendarDays } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDailyStatus } from "@/lib/daily/status";
import { PageIntro } from "@/components/page-intro";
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
      <PageIntro
        icon={CalendarDays}
        badge={nav("daily")}
        title={t("title")}
        description={t("subtitle")}
      />

      <DailyPlay initialStatus={status} loggedIn={Boolean(user)} />
    </div>
  );
}
