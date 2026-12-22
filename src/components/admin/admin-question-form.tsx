"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, Check, Loader2, Save, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import type { AdminQuestion, QuestionFormValues } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const CATEGORIES: QuestionFormValues["category"][] = [
  "general",
  "characters",
  "studios",
  "music",
  "plot",
  "classics",
];
const DIFFICULTIES: QuestionFormValues["difficulty"][] = [1, 2, 3, 4, 5];
const LOCALES: QuestionFormValues["locale"][] = ["uz", "ru", "en"];
const STATUSES: QuestionFormValues["status"][] = ["draft", "approved", "rejected"];

type AnimeOption = { id: string; title: string; titleNative: string | null; year: number | null };
type SelectedAnime = { id: string; title: string };

function AnimePicker({
  value,
  onChange,
}: {
  value: SelectedAnime | null;
  onChange: (value: SelectedAnime | null) => void;
}) {
  const t = useTranslations("admin.question");
  const tCommon = useTranslations("common");
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<AnimeOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [searched, setSearched] = React.useState(false);
  const seqRef = React.useRef(0);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      setSearched(false);
      return;
    }
    const controller = new AbortController();
    const seq = ++seqRef.current;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search/anime?q=${encodeURIComponent(q)}&limit=8`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("search failed");
        const data = (await response.json()) as { results?: AnimeOption[] };
        if (seq !== seqRef.current) return;
        setResults(Array.isArray(data.results) ? data.results : []);
        setSearched(true);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (seq !== seqRef.current) return;
        setResults([]);
        setSearched(true);
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-2 text-sm">
        <span className="min-w-0 truncate font-medium">{value.title}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange(null)}
          aria-label={tCommon("cancel")}
        >
          <X className="size-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("animeSearchPlaceholder")}
          aria-label={t("anime")}
          autoComplete="off"
          className="pr-9 pl-10"
        />
        {loading ? (
          <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : null}
      </div>
      {query.trim().length >= 2 && searched ? (
        <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-xl">
          {results.length > 0 ? (
            <ul className="max-h-60 overflow-y-auto">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ id: item.id, title: item.title });
                      setQuery("");
                      setResults([]);
                      setSearched(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {[item.year ? String(item.year) : null, item.titleNative]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-2.5 text-sm text-muted-foreground">{t("animeSearchEmpty")}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function AdminQuestionForm({
  editing,
  onSaved,
  onCancelEdit,
}: {
  editing: AdminQuestion | null;
  onSaved: (result: { question: AdminQuestion; wasEdit: boolean }) => void;
  onCancelEdit: () => void;
}) {
  const t = useTranslations("admin.question");
  const tStatus = useTranslations("admin.status");
  const tTrivia = useTranslations("play.trivia");
  const tDifficulty = useTranslations("difficulty");
  const tErrors = useTranslations("errors");

  const [text, setText] = React.useState(editing?.text ?? "");
  const [explanation, setExplanation] = React.useState(editing?.explanation ?? "");
  const [category, setCategory] = React.useState<QuestionFormValues["category"]>(
    (editing?.category as QuestionFormValues["category"] | undefined) ?? "general",
  );
  const [difficulty, setDifficulty] = React.useState<QuestionFormValues["difficulty"]>(
    (editing?.difficulty as QuestionFormValues["difficulty"] | undefined) ?? 3,
  );
  const [locale, setLocale] = React.useState<QuestionFormValues["locale"]>(
    editing?.locale ?? "uz",
  );
  const [status, setStatus] = React.useState<QuestionFormValues["status"]>(
    editing?.status ?? "approved",
  );
  const [anime, setAnime] = React.useState<SelectedAnime | null>(
    editing?.animeId ? { id: editing.animeId, title: editing.animeTitle ?? editing.animeId } : null,
  );
  const [options, setOptions] = React.useState<string[]>(() =>
    editing ? [0, 1, 2, 3].map((index) => editing.options[index]?.text ?? "") : ["", "", "", ""],
  );
  const [correctIndex, setCorrectIndex] = React.useState<number>(() => {
    if (!editing) return 0;
    const found = editing.options.findIndex((option) => option.isCorrect);
    return found >= 0 ? found : 0;
  });
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const inFlightRef = React.useRef(false);

  function updateOption(index: number, value: string) {
    setOptions((previous) => previous.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current) return;
    setFormError(null);

    const cleanOptions = options.map((option) => option.trim());
    const hasEmpty = cleanOptions.some((option) => option.length === 0);
    const hasDuplicate =
      new Set(cleanOptions.map((option) => option.toLowerCase())).size !== cleanOptions.length;
    if (hasEmpty || hasDuplicate) {
      setFormError(t("validation"));
      return;
    }
    if (text.trim().length < 8) {
      setFormError(t("validation"));
      return;
    }

    inFlightRef.current = true;
    setSaving(true);
    try {
      const payload = {
        text: text.trim(),
        explanation: explanation.trim(),
        category,
        difficulty,
        locale,
        status,
        animeId: anime ? anime.id : null,
        options: cleanOptions.map((optionText, index) => ({
          text: optionText,
          isCorrect: index === correctIndex,
        })),
      };
      const response = await fetch(
        editing ? `/api/admin/questions/${editing.id}` : "/api/admin/questions",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await readJsonSafe(response);
      if (!response.ok) {
        const message = tErrors(parseApiError(data).code);
        setFormError(message);
        return;
      }
      const question = (data as { question?: AdminQuestion }).question;
      if (!question) {
        setFormError(tErrors("generic"));
        return;
      }
      toast.success(editing ? t("updated") : t("created"));
      onSaved({ question, wasEdit: Boolean(editing) });
    } catch {
      setFormError(tErrors("network"));
    } finally {
      inFlightRef.current = false;
      setSaving(false);
    }
  }

  const difficultyLabel = (value: QuestionFormValues["difficulty"]) =>
    tDifficulty((String(value) as "1" | "2" | "3" | "4" | "5"));

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
      {editing ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-violet/30 bg-brand-violet/10 px-4 py-2.5 text-sm">
          <span className="font-semibold">{t("edit")}</span>
          <Button type="button" variant="ghost" size="sm" onClick={onCancelEdit}>
            {t("cancelEdit")}
          </Button>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="question-text">{t("text")}</Label>
        <Textarea
          id="question-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("textPlaceholder")}
          rows={3}
          maxLength={500}
          required
          disabled={saving}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label>{t("category")}</Label>
          <Select
            value={category}
            onValueChange={(value) => setCategory(value as QuestionFormValues["category"])}
            disabled={saving}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((item) => (
                <SelectItem key={item} value={item}>
                  {tTrivia(`categories.${item}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>{t("difficulty")}</Label>
          <Select
            value={String(difficulty)}
            onValueChange={(value) =>
              setDifficulty(Number(value) as QuestionFormValues["difficulty"])
            }
            disabled={saving}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DIFFICULTIES.map((value) => (
                <SelectItem key={value} value={String(value)}>
                  {value} — {difficultyLabel(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>{t("locale")}</Label>
          <Select
            value={locale}
            onValueChange={(value) => setLocale(value as QuestionFormValues["locale"])}
            disabled={saving}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>{t("status")}</Label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as QuestionFormValues["status"])}
            disabled={saving}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {tStatus(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="question-explanation">{t("explanation")}</Label>
        <Textarea
          id="question-explanation"
          value={explanation}
          onChange={(event) => setExplanation(event.target.value)}
          placeholder={t("explanationPlaceholder")}
          rows={2}
          maxLength={1000}
          disabled={saving}
        />
      </div>

      <div className="space-y-1.5">
        <Label>{t("anime")}</Label>
        <AnimePicker value={anime} onChange={setAnime} />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("options")}</legend>
        <p className="text-xs text-muted-foreground">{t("selectCorrect")}</p>
        <div className="space-y-2">
          {options.map((option, index) => {
            const isCorrect = correctIndex === index;
            return (
              <div key={index} className="flex items-center gap-2.5">
                <label
                  className={cn(
                    "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors",
                    isCorrect
                      ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "border-border bg-background/60 text-muted-foreground hover:bg-muted",
                  )}
                  title={t("correctMark")}
                >
                  <input
                    type="radio"
                    name="correct-option"
                    className="sr-only"
                    checked={isCorrect}
                    onChange={() => setCorrectIndex(index)}
                    aria-label={`${t("correctMark")}: ${index + 1}`}
                    disabled={saving}
                  />
                  {isCorrect ? <Check className="size-4" /> : <span className="font-mono text-xs">{index + 1}</span>}
                </label>
                <Input
                  value={option}
                  onChange={(event) => updateOption(index, event.target.value)}
                  placeholder={t("optionPlaceholder", { n: index + 1 })}
                  aria-label={t("optionPlaceholder", { n: index + 1 })}
                  maxLength={200}
                  disabled={saving}
                />
                {isCorrect ? (
                  <span className="hidden shrink-0 text-xs font-semibold text-emerald-600 sm:inline dark:text-emerald-300">
                    {t("correctMark")}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </fieldset>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" variant="gradient" size="lg" disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? t("saving") : editing ? t("save") : t("create")}
        </Button>
        {editing ? (
          <Button type="button" variant="outline" size="lg" onClick={onCancelEdit} disabled={saving}>
            {t("cancelEdit")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
