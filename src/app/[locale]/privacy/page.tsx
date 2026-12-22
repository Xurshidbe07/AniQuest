import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Badge } from "@/components/ui/badge";

const SECTIONS = ["collect", "use", "storage", "thirdParty", "rights", "contact"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("privacyTitle"), description: t("privacyIntro") };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);
  const [t, footer] = await Promise.all([getTranslations("legal"), getTranslations("footer")]);

  return (
    <article className="mx-auto max-w-3xl px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <Badge variant="brand" className="gap-1.5 px-3 py-1">
        <ShieldCheck className="size-3.5" />
        {footer("privacy")}
      </Badge>
      <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {t("privacyTitle")}
      </h1>
      <p className="mt-1.5 text-xs text-muted-foreground">{t("privacyUpdated")}</p>
      <p className="pretty mt-5 text-base leading-relaxed text-muted-foreground">
        {t("privacyIntro")}
      </p>

      <div className="mt-8 space-y-4">
        {SECTIONS.map((section, index) => (
          <section
            key={section}
            className="rounded-2xl border border-border bg-card/80 p-5 shadow-sm sm:p-6"
          >
            <h2 className="font-display flex items-start gap-2.5 text-lg font-bold">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-violet/15 font-mono text-xs text-brand-violet dark:text-brand-cyan">
                {index + 1}
              </span>
              {t(`privacySections.${section}Title`)}
            </h2>
            <p className="pretty mt-2.5 text-sm leading-relaxed text-muted-foreground">
              {t(`privacySections.${section}Body`)}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
