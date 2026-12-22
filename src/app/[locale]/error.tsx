"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { captureException } from "@/lib/monitoring";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errors");
  const tCommon = useTranslations("common");

  React.useEffect(() => {
    void captureException(error, { digest: error.digest, boundary: "locale" });
  }, [error]);

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <span className="flex size-14 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
        <AlertTriangle className="size-7" />
      </span>
      <h1 className="font-display mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
        {t("boundaryTitle")}
      </h1>
      <p className="pretty mt-3 text-sm text-muted-foreground sm:text-base">
        {t("boundaryDescription")}
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-xs text-muted-foreground/80">ID: {error.digest}</p>
      ) : null}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={reset} className="gap-2">
          <RotateCcw className="size-4" />
          {tCommon("retry")}
        </Button>
        <Button asChild variant="outline" className="gap-2">
          <Link href="/">
            <Home className="size-4" />
            {t("goHome")}
          </Link>
        </Button>
      </div>
    </section>
  );
}
