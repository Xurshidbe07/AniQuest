-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "GameMode" AS ENUM ('character', 'opening', 'trivia', 'daily');

-- CreateEnum
CREATE TYPE "GameSessionStatus" AS ENUM ('active', 'finished', 'abandoned');

-- CreateEnum
CREATE TYPE "QuestionCategory" AS ENUM ('general', 'characters', 'studios', 'music', 'plot', 'classics');

-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('draft', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "AppLocale" AS ENUM ('uz', 'ru', 'en');

-- CreateEnum
CREATE TYPE "OpeningStatus" AS ENUM ('pending', 'ready', 'failed');

-- CreateEnum
CREATE TYPE "ReportTargetType" AS ENUM ('character', 'question', 'opening', 'round');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('open', 'resolved', 'dismissed');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "email_verified" TIMESTAMP(3),
    "image" TEXT,
    "locale" "AppLocale" NOT NULL DEFAULT 'uz',
    "role" "Role" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "session_token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("session_token")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "user_stats" (
    "user_id" TEXT NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 0,
    "total_games" INTEGER NOT NULL DEFAULT 0,
    "correct_answers" INTEGER NOT NULL DEFAULT 0,
    "best_streak" INTEGER NOT NULL DEFAULT 0,
    "current_streak" INTEGER NOT NULL DEFAULT 0,
    "last_played_date" DATE,
    "character_correct" INTEGER NOT NULL DEFAULT 0,
    "trivia_correct" INTEGER NOT NULL DEFAULT 0,
    "opening_correct" INTEGER NOT NULL DEFAULT 0,
    "daily_completed" INTEGER NOT NULL DEFAULT 0,
    "high_score" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_stats_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "anime" (
    "id" TEXT NOT NULL,
    "anilist_id" INTEGER NOT NULL,
    "title_romaji" TEXT NOT NULL,
    "title_english" TEXT,
    "title_native" TEXT,
    "synonyms" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cover_url" TEXT,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "year" INTEGER,
    "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "studio" TEXT,
    "format" TEXT,
    "episodes" INTEGER,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "anime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "characters" (
    "id" TEXT NOT NULL,
    "anilist_id" INTEGER NOT NULL,
    "anime_id" TEXT NOT NULL,
    "name_full" TEXT NOT NULL,
    "name_native" TEXT,
    "alt_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "image_url" TEXT NOT NULL,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "difficulty" INTEGER NOT NULL DEFAULT 3,
    "role" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "characters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "openings" (
    "id" TEXT NOT NULL,
    "anime_id" TEXT NOT NULL,
    "theme_slug" TEXT NOT NULL,
    "song_title" TEXT,
    "artist" TEXT,
    "audio_url" TEXT,
    "video_url" TEXT,
    "start_offset_sec" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "clip_key" TEXT,
    "source" TEXT NOT NULL DEFAULT 'AnimeThemes',
    "source_url" TEXT,
    "status" "OpeningStatus" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "openings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "category" "QuestionCategory" NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 3,
    "text" TEXT NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',
    "anime_id" TEXT,
    "locale" "AppLocale" NOT NULL DEFAULT 'uz',
    "status" "QuestionStatus" NOT NULL DEFAULT 'draft',
    "created_by" TEXT,
    "source" TEXT,
    "dedupe_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_options" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "mode" "GameMode" NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 3,
    "total_rounds" INTEGER NOT NULL,
    "status" "GameSessionStatus" NOT NULL DEFAULT 'active',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "score" INTEGER NOT NULL DEFAULT 0,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "xp_earned" INTEGER NOT NULL DEFAULT 0,
    "seed" TEXT NOT NULL,
    "locale" "AppLocale" NOT NULL DEFAULT 'uz',
    "daily_challenge_id" TEXT,

    CONSTRAINT "game_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_rounds" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "round_no" INTEGER NOT NULL,
    "kind" "GameMode" NOT NULL,
    "payload" JSONB NOT NULL,
    "answer_ref" TEXT NOT NULL,
    "meta" JSONB NOT NULL,
    "user_answer" JSONB,
    "is_correct" BOOLEAN,
    "hints_used" INTEGER NOT NULL DEFAULT 0,
    "time_ms" INTEGER,
    "score" INTEGER NOT NULL DEFAULT 0,
    "reveal_level" INTEGER NOT NULL DEFAULT 0,
    "served_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answered_at" TIMESTAMP(3),

    CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_challenges" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "seed" TEXT NOT NULL,
    "config" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_entries" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "session_id" TEXT,
    "score" INTEGER NOT NULL,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "rounds_result" JSONB,
    "finished_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "target_type" "ReportTargetType" NOT NULL,
    "target_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_provider_account_id_key" ON "accounts"("provider", "provider_account_id");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "anime_anilist_id_key" ON "anime"("anilist_id");

-- CreateIndex
CREATE INDEX "anime_popularity_idx" ON "anime"("popularity" DESC);

-- CreateIndex
CREATE INDEX "anime_year_idx" ON "anime"("year");

-- CreateIndex
CREATE UNIQUE INDEX "characters_anilist_id_key" ON "characters"("anilist_id");

-- CreateIndex
CREATE INDEX "characters_difficulty_idx" ON "characters"("difficulty");

-- CreateIndex
CREATE INDEX "characters_anime_id_idx" ON "characters"("anime_id");

-- CreateIndex
CREATE INDEX "characters_popularity_idx" ON "characters"("popularity" DESC);

-- CreateIndex
CREATE INDEX "openings_status_idx" ON "openings"("status");

-- CreateIndex
CREATE UNIQUE INDEX "openings_anime_id_theme_slug_key" ON "openings"("anime_id", "theme_slug");

-- CreateIndex
CREATE UNIQUE INDEX "questions_dedupe_key_key" ON "questions"("dedupe_key");

-- CreateIndex
CREATE INDEX "questions_status_locale_difficulty_category_idx" ON "questions"("status", "locale", "difficulty", "category");

-- CreateIndex
CREATE INDEX "questions_category_idx" ON "questions"("category");

-- CreateIndex
CREATE INDEX "questions_anime_id_idx" ON "questions"("anime_id");

-- CreateIndex
CREATE INDEX "question_options_question_id_idx" ON "question_options"("question_id");

-- CreateIndex
CREATE INDEX "game_sessions_user_id_finished_at_idx" ON "game_sessions"("user_id", "finished_at" DESC);

-- CreateIndex
CREATE INDEX "game_sessions_mode_finished_at_idx" ON "game_sessions"("mode", "finished_at");

-- CreateIndex
CREATE INDEX "game_sessions_status_idx" ON "game_sessions"("status");

-- CreateIndex
CREATE INDEX "game_sessions_daily_challenge_id_idx" ON "game_sessions"("daily_challenge_id");

-- CreateIndex
CREATE INDEX "game_rounds_session_id_idx" ON "game_rounds"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "game_rounds_session_id_round_no_key" ON "game_rounds"("session_id", "round_no");

-- CreateIndex
CREATE UNIQUE INDEX "daily_challenges_date_key" ON "daily_challenges"("date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_entries_session_id_key" ON "daily_entries"("session_id");

-- CreateIndex
CREATE INDEX "daily_entries_user_id_finished_at_idx" ON "daily_entries"("user_id", "finished_at");

-- CreateIndex
CREATE INDEX "daily_entries_challenge_id_score_idx" ON "daily_entries"("challenge_id", "score" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "daily_entries_challenge_id_user_id_key" ON "daily_entries"("challenge_id", "user_id");

-- CreateIndex
CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "reports_target_type_target_id_idx" ON "reports"("target_type", "target_id");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_stats" ADD CONSTRAINT "user_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "characters" ADD CONSTRAINT "characters_anime_id_fkey" FOREIGN KEY ("anime_id") REFERENCES "anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "openings" ADD CONSTRAINT "openings_anime_id_fkey" FOREIGN KEY ("anime_id") REFERENCES "anime"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_anime_id_fkey" FOREIGN KEY ("anime_id") REFERENCES "anime"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_daily_challenge_id_fkey" FOREIGN KEY ("daily_challenge_id") REFERENCES "daily_challenges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_entries" ADD CONSTRAINT "daily_entries_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "daily_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_entries" ADD CONSTRAINT "daily_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
