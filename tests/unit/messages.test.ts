import { describe, expect, it } from "vitest";
import uz from "@/messages/uz.json";
import ru from "@/messages/ru.json";
import en from "@/messages/en.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      result[path] = value;
    } else {
      Object.assign(result, flatten(value, path));
    }
  }
  return result;
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();
}

describe("i18n messages", () => {
  const flatUz = flatten(uz as Tree);
  const flatRu = flatten(ru as Tree);
  const flatEn = flatten(en as Tree);

  it("has identical keys across uz, ru and en", () => {
    const uzKeys = Object.keys(flatUz).sort();
    expect(Object.keys(flatRu).sort()).toEqual(uzKeys);
    expect(Object.keys(flatEn).sort()).toEqual(uzKeys);
  });

  it("has no empty translations and matching interpolation placeholders", () => {
    for (const [key, value] of Object.entries(flatUz)) {
      for (const [locale, flat] of [
        ["uz", flatUz],
        ["ru", flatRu],
        ["en", flatEn],
      ] as const) {
        const text = flat[key];
        expect(text, `${locale}:${key} mavjud bo‘lishi kerak`).toBeTruthy();
        expect(text?.trim().length, `${locale}:${key} bo‘sh bo‘lmasligi kerak`).toBeGreaterThan(0);
        expect(placeholders(text ?? ""), `${locale}:${key} placeholderlari`).toEqual(
          placeholders(value),
        );
      }
    }
  });
});
