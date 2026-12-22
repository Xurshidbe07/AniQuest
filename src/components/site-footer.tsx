import { getTranslations } from "next-intl/server";
import { Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-border/70 bg-surface/60">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="col-span-2 md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-pink via-brand-violet to-brand-violet text-white">
              <Sparkles className="size-5" />
            </span>
            <span className="font-display text-xl font-bold">
              Anime<span className="text-gradient">Quiz</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("tagline")}
          </p>
          <p className="mt-4 max-w-md text-xs leading-relaxed text-muted-foreground/80">
            {t("disclaimer")}
          </p>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            {t("game")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/play/character" className="text-muted-foreground transition hover:text-foreground">
                {nav("character")}
              </Link>
            </li>
            <li>
              <Link href="/play/trivia" className="text-muted-foreground transition hover:text-foreground">
                {nav("trivia")}
              </Link>
            </li>
            <li>
              <Link href="/play/opening" className="text-muted-foreground transition hover:text-foreground">
                {nav("opening")}
              </Link>
            </li>
            <li>
              <Link href="/daily" className="text-muted-foreground transition hover:text-foreground">
                {nav("daily")}
              </Link>
            </li>
            <li>
              <Link href="/leaderboard" className="text-muted-foreground transition hover:text-foreground">
                {nav("leaderboard")}
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            {t("info")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/privacy" className="text-muted-foreground transition hover:text-foreground">
                {t("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-muted-foreground transition hover:text-foreground">
                {t("terms")}
              </Link>
            </li>
            <li>
              <Link href="/profile" className="text-muted-foreground transition hover:text-foreground">
                {nav("profile")}
              </Link>
            </li>
          </ul>
        </div>

        <div className="col-span-2 md:col-span-3">
          <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            {t("sources")}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <a
                href="https://anilist.co"
                target="_blank"
                rel="noreferrer noopener"
                className="transition hover:text-foreground"
              >
                {t("sourceAniList")}
              </a>
            </li>
            <li>
              <a
                href="https://animethemes.moe"
                target="_blank"
                rel="noreferrer noopener"
                className="transition hover:text-foreground"
              >
                {t("sourceAnimeThemes")}
              </a>
            </li>
            <li>
              <a
                href="https://jikan.moe"
                target="_blank"
                rel="noreferrer noopener"
                className="transition hover:text-foreground"
              >
                {t("sourceJikan")}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>{t("copyright", { year })}</p>
          <p className="text-muted-foreground/80">AniList · AnimeThemes · Jikan</p>
        </div>
      </div>
    </footer>
  );
}
