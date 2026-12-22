import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Music } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { Badge } from "@/components/ui/badge";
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

  const [user, t, nav] = await Promise.all([
    getCurrentUser(),
    getTranslations("play.opening"),
    getTranslations("nav"),
  ]);

  return (
    <div>
      <section className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
        <Badge variant="brand" className="gap-1.5 px-3 py-1">
          <Music className="size-3.5" />
          {nav("opening")}
        </Badge>
        <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {t("title")}
        </h1>
        <p className="pretty mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("description")}
        </p>
      </section>

      <OpeningPlay loggedIn={Boolean(user)} />
    </div>
  );
}
