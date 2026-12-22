/**
 * Kunlik challenge natijasini ulashish uchun emoji-grid (Wordle uslubida).
 *   🟩 — to‘g‘ri javob
 *   🟥 — noto‘g‘ri javob
 *   ⬛ — javob berilmagan (timeout)
 */

export type ShareRound = {
  isCorrect: boolean;
  answered?: boolean;
};

export function buildDailyGrid(rounds: readonly ShareRound[]): string {
  return rounds
    .map((round) => {
      if (round.isCorrect) return "🟩";
      if (round.answered === false) return "⬛";
      return "🟥";
    })
    .join("");
}

/** OG rasm URL’i uchun xavfsiz qisqa pattern: 1 = to‘g‘ri, 0 = xato, 2 = javobsiz. */
export function buildDailyPattern(rounds: readonly ShareRound[]): string {
  return rounds.map((round) => (round.isCorrect ? "1" : round.answered === false ? "2" : "0")).join("");
}

export function normalizeDailyPattern(pattern: string): Array<"correct" | "wrong" | "empty"> {
  return pattern
    .slice(0, 15)
    .split("")
    .map((char) => (char === "1" ? "correct" : char === "2" ? "empty" : "wrong"));
}
