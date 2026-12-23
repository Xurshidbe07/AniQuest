import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FileText } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Badge } from "@/components/ui/badge";

const SECTIONS = ["use", "accounts", "content", "daily", "changes", "contact"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("termsTitle"), description: t("termsIntro") };
}

export default async function TermsPage({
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
        <FileText className="size-3.5" />
        {footer("terms")}
      </Badge>
      <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {t("termsTitle")}
      </h1>
      <p className="mt-1.5 text-xs text-muted-foreground">{t("termsUpdated")}</p>
      <p className="pretty mt-5 text-base leading-relaxed text-muted-foreground">
        {t("termsIntro")}
      </p>

      <div className="mt-8 space-y-4">
        {SECTIONS.map((section, index) => (
          <section
            key={section}
            className="rounded-2xl border border-border bg-card/80 p-5 shadow-sm sm:p-6"
          >
            <h2 className="font-display flex items-start gap-2.5 text-lg font-bold">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-crimson/15 font-mono text-xs text-brand-crimson">
                {index + 1}
              </span>
              {t(`termsSections.${section}Title`)}
            </h2>
            <p className="pretty mt-2.5 text-sm leading-relaxed text-muted-foreground">
              {t(`termsSections.${section}Body`)}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
