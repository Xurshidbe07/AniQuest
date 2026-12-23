"use client";

import * as React from "react";
import { signOut } from "next-auth/react";
import { useTranslations } from "next-intl";
import {
  CalendarCheck,
  Disc3,
  Home,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Trophy,
  UserRound,
  UserRoundSearch,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export type HeaderUser = {
  name: string;
  email: string;
  image: string | null;
  isAdmin: boolean;
};

const NAV_ITEMS = [
  { key: "character", href: "/play/character", icon: UserRoundSearch },
  { key: "trivia", href: "/play/trivia", icon: ListChecks },
  { key: "opening", href: "/play/opening", icon: Disc3 },
  { key: "daily", href: "/daily", icon: CalendarCheck },
  { key: "leaderboard", href: "/leaderboard", icon: Trophy },
] as const;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function SiteHeader({ user }: { user: HeaderUser | null }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    await signOut({ redirect: false });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="glass sticky top-0 z-40 border-b border-border/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-xl"
          aria-label="AniQuest"
        >
          <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-white shadow-lg shadow-brand-crimson/20 transition-transform group-hover:scale-105 group-hover:rotate-3">
            <Sparkles className="size-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight">
            Ani<span className="text-gradient">Quest</span>
          </span>
        </Link>

        <nav className="ml-2 hidden items-center gap-0.5 lg:flex xl:ml-4" aria-label="Main">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-medium whitespace-nowrap transition-colors xl:px-3 xl:text-sm",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {/* 1024–1279px da matn bir qatorga sig‘ishi uchun ikonka yashiriladi. */}
                <Icon className="hidden size-4 xl:block" />
                <span>{t(item.key)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="ml-1 rounded-full ring-2 ring-transparent transition hover:ring-brand-crimson/40 focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={user.name}
                >
                  <Avatar className="size-9">
                    {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                    <AvatarFallback className="bg-gradient-to-br from-brand-crimson-deep to-brand-teal-deep text-xs font-bold text-white">
                      {initials(user.name) || "AQ"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="flex flex-col gap-0.5">
                  <span className="flex items-center gap-1.5 truncate font-semibold">
                    {user.name}
                    {user.isAdmin ? (
                      <Badge variant="brand" className="gap-0.5 px-1.5 py-0 text-[10px]">
                        <Shield className="size-2.5" /> {t("admin")}
                      </Badge>
                    ) : null}
                  </span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <UserRound className="size-4" /> {t("profile")}
                  </Link>
                </DropdownMenuItem>
                {user.isAdmin ? (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">
                      <Shield className="size-4" /> {t("admin")}
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                  <LogOut className="size-4" /> {t("logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="gradient" size="sm" className="ml-1.5 hidden sm:inline-flex">
              <Link href="/login">
                <LogIn className="size-4" /> {t("login")}
              </Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t("closeMenu") : t("openMenu")}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {open ? (
        <div id="mobile-nav" className="border-t border-border/70 bg-background/95 lg:hidden">
          <nav className="mx-auto grid max-w-7xl gap-1 px-4 py-3 sm:px-6" aria-label="Mobile">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
            >
              <Home className="size-4 text-muted-foreground" /> {t("home")}
            </Link>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium",
                    active ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                  )}
                >
                  <Icon className="size-4 text-muted-foreground" /> {t(item.key)}
                </Link>
              );
            })}
            {!user ? (
              <Button asChild variant="gradient" className="mt-2">
                <Link href="/login">
                  <LogIn className="size-4" /> {t("login")}
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="mt-2">
                <Link href="/profile">
                  <UserRound className="size-4" /> {t("profile")}
                </Link>
              </Button>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
