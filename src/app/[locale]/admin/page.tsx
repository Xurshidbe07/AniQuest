import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Shield } from "lucide-react";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/current-user";
import { Badge } from "@/components/ui/badge";
import { AdminAccessDenied, AdminDashboard } from "@/components/admin/admin-dashboard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "admin" });
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  };
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const [user, t] = await Promise.all([getCurrentUser(), getTranslations("admin")]);
  if (!user?.isAdmin) {
    return <AdminAccessDenied loggedIn={Boolean(user)} />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Badge variant="brand" className="gap-1.5 px-3 py-1">
        <Shield className="size-3.5" />
        {user.name}
      </Badge>
      <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {t("title")}
      </h1>
      <p className="pretty mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        {t("subtitle")}
      </p>
      <div className="mt-6">
        <AdminDashboard />
      </div>
    </div>
  );
}
