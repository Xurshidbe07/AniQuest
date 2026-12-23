"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, Flag, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import { cn } from "@/lib/utils";

const REASONS = ["wrongImage", "wrongQuestion", "wrongAnswer", "audioIssue", "other"] as const;
type ReportReason = (typeof REASONS)[number];

/**
 * Raund/savol xatosi haqida hisobot yuborish tugmasi va dialogi.
 * `targetType: "round"` va `targetId: "<sessionId>:<roundNo>"` ko‘rinishida yuboriladi.
 */
export function ReportButton({
  targetType = "round",
  targetId,
  className,
  compact = false,
}: {
  targetType?: "character" | "question" | "opening" | "round";
  targetId: string;
  className?: string;
  compact?: boolean;
}) {
  const t = useTranslations("report");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState<ReportReason | null>(null);
  const [details, setDetails] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function reset() {
    setReason(null);
    setDetails("");
    setSubmitting(false);
    setSubmitted(false);
    setError(null);
  }

  async function submit() {
    if (!reason || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId,
          reason,
          details: details.trim() || undefined,
        }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        setError(tErrors(parseApiError(data).code));
        return;
      }
      setSubmitted(true);
    } catch {
      setError(tErrors("network"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size={compact ? "sm" : "default"}
          className={cn("gap-1.5 text-muted-foreground", compact && "h-8 px-2.5 text-xs", className)}
        >
          <Flag className="size-3.5" />
          {t("button")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        {submitted ? (
          <div className="space-y-4 py-2 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="size-6" />
            </span>
            <DialogHeader className="items-center text-center">
              <DialogTitle className="text-center">{t("title")}</DialogTitle>
              <DialogDescription className="text-center">{t("submitted")}</DialogDescription>
            </DialogHeader>
            <Button type="button" variant="gradient" className="w-full" onClick={() => setOpen(false)}>
              {tCommon("close")}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Flag className="size-4 text-brand-crimson" /> {t("title")}
              </DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">{t("reason")}</legend>
                <div className="grid gap-2" role="radiogroup" aria-label={t("reason")}>
                  {REASONS.map((item) => {
                    const active = reason === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setReason(item)}
                        disabled={submitting}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                          active
                            ? "border-brand-crimson bg-brand-crimson/10 font-semibold"
                            : "border-border bg-background/60 hover:bg-muted",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-full border",
                            active ? "border-brand-crimson" : "border-muted-foreground/50",
                          )}
                        >
                          {active ? <span className="size-2 rounded-full bg-brand-crimson" /> : null}
                        </span>
                        {t(`reasons.${item}`)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor="report-details">
                  {t("details")} <span className="font-normal text-muted-foreground">({tCommon("optional")})</span>
                </Label>
                <Textarea
                  id="report-details"
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder={t("detailsPlaceholder")}
                  maxLength={500}
                  rows={3}
                  disabled={submitting}
                />
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="gradient"
                onClick={() => void submit()}
                disabled={!reason || submitting}
              >
                {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                {submitting ? t("submitting") : t("submit")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
