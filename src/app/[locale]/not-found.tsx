import { getTranslations } from "next-intl/server";
import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default async function LocaleNotFound() {
  const [t, nav] = await Promise.all([getTranslations("errors"), getTranslations("nav")]);

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-xl shadow-brand-teal/25">
        <Compass className="size-8" />
      </span>
      <p className="font-display mt-6 text-6xl font-extrabold tracking-tight text-gradient">404</p>
      <h1 className="font-display mt-2 text-2xl font-bold">{t("notFound")}</h1>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild variant="gradient" size="lg">
          <Link href="/">
            <ArrowLeft className="size-4" /> {nav("home")}
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/leaderboard">{nav("leaderboard")}</Link>
        </Button>
      </div>
    </section>
  );
}
