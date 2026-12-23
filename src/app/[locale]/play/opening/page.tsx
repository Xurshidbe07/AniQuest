import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Music } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { PageIntro } from "@/components/page-intro";
import { OpeningPlay } from "@/components/game/opening-play";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "play.opening" });
  return { title: t("title"), description: t("description") };
}

export default async function OpeningPlayPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const [user, t, nav, readyOpenings] = await Promise.all([
    getCurrentUser(),
    getTranslations("play.opening"),
    getTranslations("nav"),
    prisma.opening.count({ where: { status: "ready" } }),
  ]);

  return (
    <div>
      <PageIntro
        icon={Music}
        badge={nav("opening")}
        title={t("title")}
        description={t("description")}
      />

      <OpeningPlay loggedIn={Boolean(user)} maxRounds={readyOpenings} />
    </div>
  );
}
