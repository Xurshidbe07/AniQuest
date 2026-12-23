import { SERIES_1 } from "./series-1";
import { SERIES_2 } from "./series-2";
import { SERIES_3 } from "./series-3";
import { SERIES_4 } from "./series-4";
import { SHONEN_1 } from "./shonen-1";
import { SHONEN_2 } from "./shonen-2";
import type { LoreBank } from "./types";

export { buildLoreQuestions } from "./build";

export const LORE_BANK: LoreBank = {
  ...SHONEN_1,
  ...SHONEN_2,
  ...SERIES_1,
  ...SERIES_2,
  ...SERIES_3,
  ...SERIES_4,
};
