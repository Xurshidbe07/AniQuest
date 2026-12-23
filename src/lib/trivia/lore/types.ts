/**
 * Syujet (anime ichidan) savoli: [qiyinlik, uz, ru, en, variantlar].
 *
 * - Birinchi variant — to‘g‘ri javob (o‘yinda variantlar aralashtiriladi).
 * - Variant: "Nom" (barcha tillarda), "lotin|кириллица" (uz+en | ru) yoki "uz|ru|en".
 * - uz matnlarida o', g' va ’ oddiy apostrof bilan yoziladi — import paytida almashtiriladi.
 * - Anime nomi savolga avtomatik qo‘shiladi, matnda takrorlash shart emas.
 *
 * Savollar o‘zimiz tomondan yozilgan (faktlar asosida); boshqa saytlardan ko‘chirilmaydi.
 */
export type LoreQuestion = readonly [
  difficulty: 1 | 2 | 3 | 4 | 5,
  uz: string,
  ru: string,
  en: string,
  options: readonly [string, string, string, string],
];

/** Franshiza kaliti (`franchises.ts`) → savollar. */
export type LoreBank = Readonly<Record<string, readonly LoreQuestion[]>>;
