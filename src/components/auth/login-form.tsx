"use client";

import * as React from "react";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { AlertCircle, ArrowRight, Loader2, LogIn, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useLocale } from "next-intl";
import { Link, getPathname, useRouter } from "@/i18n/navigation";
import type { ProviderAvailability } from "@/lib/auth/providers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

export function LoginForm({
  providers,
  initialError,
}: {
  providers: ProviderAvailability;
  initialError?: string;
}) {
  const t = useTranslations("auth");
  const errors = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();

  const [pending, setPending] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(
    initialError ? t("signInError") : null,
  );
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");

  const hasOAuth = providers.google || providers.discord;

  async function handleOAuth(provider: "google" | "discord") {
    setError(null);
    setPending(provider);
    try {
      const callbackUrl = `${window.location.origin}${getPathname({ locale, href: "/profile" })}`;
      await signIn(provider, { callbackUrl });
    } catch {
      setError(t("signInError"));
      setPending(null);
    }
  }

  async function handleDemoSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) {
      setError(t("nameTooShort"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t("invalidEmail"));
      return;
    }

    setPending("demo");
    try {
      const result = await signIn("demo", {
        email: cleanEmail,
        name: cleanName,
        redirect: false,
        callbackUrl: "/profile",
      });
      if (!result || result.error) {
        setError(errors("invalidCredentials"));
        setPending(null);
        return;
      }
      router.push("/profile");
      router.refresh();
    } catch {
      setError(t("signInError"));
      setPending(null);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:py-16">
      {/* Intro panel */}
      <div className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-brand-violet via-brand-pink to-rose-500 p-8 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute inset-0 bg-halftone opacity-20" />
        <div aria-hidden className="absolute -right-16 -bottom-16 size-64 rounded-full bg-white/15 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles className="size-3.5" /> Anime Quiz
          </span>
          <h2 className="font-display mt-8 text-4xl leading-tight font-bold text-balance">
            {t("loginTitle")}
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/85">{t("loginSubtitle")}</p>
        </div>
        <ul className="relative mt-10 space-y-4 text-sm">
          {[
            { icon: ShieldCheck, text: t("benefitProgress") },
            { icon: Sparkles, text: t("benefitStreak") },
          ].map((item, index) => (
            <li key={index} className="flex items-start gap-3 rounded-2xl bg-white/10 p-3.5 backdrop-blur">
              <item.icon className="mt-0.5 size-5 shrink-0" />
              <span className="leading-relaxed text-white/90">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Form */}
      <Card className="card-glow justify-center border-border/80">
        <CardHeader className="px-6 pt-7 sm:px-8">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-pink to-brand-violet text-white shadow-lg">
            <LogIn className="size-6" />
          </div>
          <CardTitle className="text-2xl sm:text-3xl">{t("loginTitle")}</CardTitle>
          <CardDescription className="mt-1 text-sm">{t("loginSubtitle")}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 px-6 pb-7 sm:px-8">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {hasOAuth ? (
            <div className="space-y-2.5">
              {providers.google ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full justify-center gap-3"
                  onClick={() => handleOAuth("google")}
                  disabled={pending !== null}
                >
                  {pending === "google" ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon />}
                  {t("google")}
                </Button>
              ) : null}
              {providers.discord ? (
                <Button
                  type="button"
                  size="lg"
                  className="w-full justify-center gap-3 bg-[#5865F2] text-white hover:bg-[#4752c4]"
                  onClick={() => handleOAuth("discord")}
                  disabled={pending !== null}
                >
                  {pending === "discord" ? <Loader2 className="size-4 animate-spin" /> : <DiscordIcon />}
                  {t("discord")}
                </Button>
              ) : null}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              {t("oauthNotConfigured")}
            </p>
          )}

          {hasOAuth && providers.demo ? (
            <div className="relative py-1">
              <Separator />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("or")}
              </span>
            </div>
          ) : null}

          {providers.demo ? (
            <form onSubmit={handleDemoSubmit} className="space-y-4">
              <div className="rounded-xl border border-brand-violet/20 bg-brand-violet/5 p-3.5">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <UserRound className="size-4 text-brand-violet" /> {t("demoTitle")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t("demoDescription")}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-name">{t("nameLabel")}</Label>
                <Input
                  id="login-name"
                  name="name"
                  autoComplete="name"
                  placeholder={t("namePlaceholder")}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={pending !== null}
                  required
                  minLength={2}
                  maxLength={60}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-email">{t("emailLabel")}</Label>
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={t("emailPlaceholder")}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={pending !== null}
                  required
                  maxLength={254}
                />
              </div>

              <Button
                type="submit"
                variant="gradient"
                size="lg"
                className="w-full"
                disabled={pending !== null}
              >
                {pending === "demo" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> {t("loggingIn")}
                  </>
                ) : (
                  <>
                    <LogIn className="size-4" /> {t("demoSubmit")}
                  </>
                )}
              </Button>
            </form>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">{t("demoDisabled")}</p>
          )}

          <div className="flex flex-col items-center gap-2 border-t border-border/70 pt-4 text-center">
            <p className="text-xs leading-relaxed text-muted-foreground">{t("guestNote")}</p>
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
              <Link href="/">
                {t("continueAsGuest")} <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
