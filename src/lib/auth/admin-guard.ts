import "server-only";
import type { NextResponse } from "next/server";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api/response";

/** Admin API route’lari uchun yagona darvoza: kirmagan → 401, admin bo‘lmagan → 403. */
export async function requireAdmin(): Promise<
  { ok: true; user: CurrentUser } | { ok: false; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, response: apiError("unauthorized", 401) };
  if (!user.isAdmin) return { ok: false, response: apiError("forbidden", 403) };
  return { ok: true, user };
}
