-- pg_trgm GIN indekslari: autocomplete va fuzzy qidiruv uchun (spec 5-bo‘lim).
-- Prisma sxemasida ifodalanmaydigan raw indekslar; migrate deploy orqali qo‘llanadi.
CREATE INDEX IF NOT EXISTS "anime_title_romaji_trgm_idx"
  ON "anime" USING GIN ("title_romaji" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "anime_title_english_trgm_idx"
  ON "anime" USING GIN ("title_english" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "anime_title_native_trgm_idx"
  ON "anime" USING GIN ("title_native" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "characters_name_full_trgm_idx"
  ON "characters" USING GIN ("name_full" gin_trgm_ops);
