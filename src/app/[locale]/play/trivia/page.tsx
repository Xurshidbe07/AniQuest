import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Brain } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listFranchiseQuizzes } from "@/lib/trivia/franchise-quizzes";
import { PageIntro } from "@/components/page-intro";
import { TriviaPlay } from "@/components/game/trivia-play";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "play.trivia" });
  return { title: t("title"), description: t("description") };
}

export default async function TriviaPlayPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const [user, t, nav, franchiseQuizzes] = await Promise.all([
    getCurrentUser(),
    getTranslations("play.trivia"),
    getTranslations("nav"),
    listFranchiseQuizzes(locale),
  ]);

  return (
    <div>
      <PageIntro
        icon={Brain}
        badge={nav("trivia")}
        title={t("title")}
        description={t("description")}
      />

      <TriviaPlay loggedIn={Boolean(user)} franchiseQuizzes={franchiseQuizzes} />
    </div>
  );
}
