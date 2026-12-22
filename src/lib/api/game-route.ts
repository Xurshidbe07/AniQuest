import type { NextResponse } from "next/server";
import { apiError } from "./response";
import { isGameError } from "@/lib/game/errors";
import { GameError } from "@/lib/game/errors";

/** O‘yin API route’lari uchun yagona xato formati. */
export function gameErrorResponse(error: unknown): NextResponse {
  if (isGameError(error)) {
    return apiError(error.code, error.status, { message: error.message });
  }
  console.error("[api/games] Kutilmagan xato:", error);
  return apiError("generic", 500);
}

export function asGameError(error: unknown): GameError {
  return isGameError(error) ? error : new GameError("generic", 500);
}
