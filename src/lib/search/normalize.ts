/** Qidiruv so‘rovini normallashtiradi: trim,Lower, ortiqcha bo‘shliqlar va apostroflar. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
