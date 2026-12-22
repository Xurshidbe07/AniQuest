-- AlterTable
ALTER TABLE "game_sessions" ADD COLUMN     "anime_id" TEXT;

-- CreateIndex
CREATE INDEX "game_sessions_anime_id_idx" ON "game_sessions"("anime_id");

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_anime_id_fkey" FOREIGN KEY ("anime_id") REFERENCES "anime"("id") ON DELETE SET NULL ON UPDATE CASCADE;
