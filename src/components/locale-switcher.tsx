"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Check, Languages } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const LOCALE_LABELS: Record<AppLocale, string> = {
  uz: "O‘zbekcha",
  ru: "Русский",
  en: "English",
};

const LOCALE_SHORT: Record<AppLocale, string> = {
  uz: "UZ",
  ru: "RU",
  en: "EN",
};

export function LocaleSwitcher() {
  const t = useTranslations("nav");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, setPending] = React.useState(false);

  function switchLocale(next: AppLocale) {
    if (next === locale) return;
    setPending(true);
    const query = searchParams.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { locale: next });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2.5"
          aria-label={`${t("language")} (${LOCALE_SHORT[locale]})`}
          disabled={pending}
        >
          <Languages className="size-4" />
          <span className="text-xs font-bold">{LOCALE_SHORT[locale]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {routing.locales.map((item) => (
          <DropdownMenuItem
            key={item}
            onClick={() => switchLocale(item)}
            className="justify-between gap-4"
          >
            <span>{LOCALE_LABELS[item]}</span>
            {item === locale ? <Check className="size-4 text-brand-crimson" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
