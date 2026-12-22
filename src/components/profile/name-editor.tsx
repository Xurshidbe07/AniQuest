"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Pencil, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NameEditor({ initialName }: { initialName: string }) {
  const t = useTranslations("profile");
  const common = useTranslations("common");
  const errors = useTranslations("errors");
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [name, setName] = React.useState(initialName);
  const [pending, setPending] = React.useState(false);

  async function save() {
    const clean = name.trim();
    if (clean.length < 2) {
      toast.error(errors("invalidInput"));
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clean }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        toast.error(data?.error ? errors("invalidInput") : errors("generic"));
        return;
      }
      toast.success(t("nameUpdated"));
      setEditing(false);
      router.refresh();
    } catch {
      toast.error(errors("network"));
    } finally {
      setPending(false);
    }
  }

  if (!editing) {
    return (
      <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
        <Pencil className="size-3.5" /> {t("editName")}
      </Button>
    );
  }

  return (
    <div className="flex w-full max-w-sm items-center gap-1.5">
      <Input
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={60}
        minLength={2}
        disabled={pending}
        autoFocus
        aria-label={t("editName")}
        onKeyDown={(event) => {
          if (event.key === "Enter") void save();
          if (event.key === "Escape") {
            setName(initialName);
            setEditing(false);
          }
        }}
      />
      <Button size="icon-sm" variant="gradient" onClick={() => void save()} disabled={pending} aria-label={t("saveName")}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        onClick={() => {
          setName(initialName);
          setEditing(false);
        }}
        disabled={pending}
        aria-label={common("cancel")}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  );
}
