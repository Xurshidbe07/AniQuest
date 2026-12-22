import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UserRoundSearch } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { PageIntro } from "@/components/page-intro";
import { CharacterPlay } from "@/components/game/character-play";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "play.character" });
  return { title: t("title"), description: t("description") };
}

export default async function CharacterPlayPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const [user, t, nav] = await Promise.all([
    getCurrentUser(),
    getTranslations("play.character"),
    getTranslations("nav"),
  ]);

  return (
    <div>
      <PageIntro
        icon={UserRoundSearch}
        badge={nav("character")}
        title={t("title")}
        description={t("description")}
      />

      <CharacterPlay loggedIn={Boolean(user)} />
    </div>
  );
}
