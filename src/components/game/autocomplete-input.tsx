"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Suggestion = { id: string; primary: string; secondary: string | null };

type AnimeSuggestion = {
  id: string;
  title: string;
  titleNative: string | null;
  year: number | null;
};

type CharacterSuggestion = {
  id: string;
  name: string;
  nameNative: string | null;
};

export function AutocompleteInput({
  id,
  value,
  onChange,
  onSelect,
  endpoint,
  placeholder,
  ariaLabel,
  disabled = false,
  autoFocus = false,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (suggestion: { id: string; label: string }) => void;
  endpoint: "anime" | "characters";
  placeholder: string;
  ariaLabel?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const t = useTranslations("play.game");
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const requestSeq = React.useRef(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  /** Ro‘yxatdan tanlangan qiymat — u uchun takliflar qayta ochilmaydi. */
  const pickedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const query = value.trim();
    if (query.length < 2 || value === pickedRef.current) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const seq = ++requestSeq.current;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search/${endpoint}?q=${encodeURIComponent(query)}&limit=8`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("search failed");
        const data = (await response.json()) as { results?: unknown };
        const raw = Array.isArray(data.results) ? data.results : [];
        let mapped: Suggestion[];
        if (endpoint === "anime") {
          mapped = (raw as AnimeSuggestion[]).map((item) => ({
            id: item.id,
            primary: item.title,
            secondary: [item.year ? String(item.year) : null, item.titleNative].filter(Boolean).join(" · ") || null,
          }));
        } else {
          mapped = (raw as CharacterSuggestion[]).map((item) => ({
            id: item.id,
            primary: item.name,
            secondary: item.nameNative,
          }));
        }
        if (seq !== requestSeq.current) return;
        setSuggestions(mapped);
        // Javob kelguncha foydalanuvchi boshqa joyga o‘tgan bo‘lsa, ro‘yxat ochilmaydi.
        setOpen(document.activeElement === inputRef.current);
        setActiveIndex(-1);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (seq !== requestSeq.current) return;
        setSuggestions([]);
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [value, endpoint]);

  function select(suggestion: Suggestion) {
    pickedRef.current = suggestion.primary;
    onChange(suggestion.primary);
    onSelect?.({ id: suggestion.id, label: suggestion.primary });
    setOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open && suggestions.length > 0) setOpen(true);
      setActiveIndex((index) => Math.min(suggestions.length - 1, index + 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(-1, index - 1));
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "Enter" && open && activeIndex >= 0) {
      const suggestion = suggestions[activeIndex];
      if (suggestion) {
        event.preventDefault();
        select(suggestion);
        return;
      }
    }
    if (event.key === "Enter" && !(open && activeIndex >= 0)) {
      // Form onSubmit ishlashi uchun default harakat saqlanadi.
      setOpen(false);
    }
  }

  const listboxId = `${id ?? "autocomplete"}-listbox`;

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          id={id}
          value={value}
          onChange={(event) => {
            pickedRef.current = null;
            onChange(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 150);
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
          }
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          autoFocus={autoFocus}
          className="h-12 pr-10 pl-10 text-base"
        />
        {loading ? (
          <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : null}
      </div>

      {open && !disabled && value.trim().length >= 2 ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={t("autocompleteLabel")}
          className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-popover p-1.5 shadow-2xl shadow-black/10"
        >
          {suggestions.length > 0 ? (
            <>
              <ul className="max-h-72 overflow-y-auto">
                {suggestions.map((suggestion, index) => (
                  <li key={suggestion.id} role="option" aria-selected={index === activeIndex}>
                    <button
                      type="button"
                      id={`${listboxId}-option-${index}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => select(suggestion)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                        index === activeIndex ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate font-medium">{suggestion.primary}</span>
                      {suggestion.secondary ? (
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {suggestion.secondary}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="border-t border-border/70 px-3 py-2 text-[11px] text-muted-foreground">
                {t("suggestionsHint")}
              </p>
            </>
          ) : loading ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">{t("searching")}</p>
          ) : (
            <p className="px-3 py-3 text-sm text-muted-foreground">{t("noSuggestions")}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
