import { NextResponse } from "next/server";
import type { ZodError } from "zod";

/**
 * API xatolarining yagona formati: { error: { code, message, details? } }.
 * `code` mijoz tomonda `errors.<code>` tarjimasiga mos keladi.
 */
export type ApiErrorCode =
  | "generic"
  | "invalidInput"
  | "unauthorized"
  | "forbidden"
  | "notFound"
  | "rateLimited"
  | "sessionExpired"
  | "sessionFinished"
  | "roundMismatch"
  | "roundAlreadyAnswered"
  | "loginRequired"
  | "dailyAlreadyPlayed"
  | "dailyNotReady"
  | "noQuestions"
  | "notEnoughQuestions"
  | "noCharacters"
  | "noOpenings"
  | "demoDisabled"
  | "invalidCredentials"
  | "claimFailed"
  | "reportFailed"
  | "hintLimit"
  | "tooManyRequests";

export function apiError(
  code: ApiErrorCode,
  status: number,
  options?: { message?: string; details?: unknown; headers?: HeadersInit },
) {
  return NextResponse.json(
    {
      error: {
        code,
        message: options?.message ?? code,
        ...(options?.details !== undefined ? { details: options.details } : {}),
      },
    },
    { status, headers: options?.headers },
  );
}

export function validationError(error: ZodError) {
  return apiError("invalidInput", 400, {
    details: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  });
}

export async function readJson(request: Request): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return { ok: false, response: apiError("invalidInput", 400, { message: "JSON tanasi noto‘g‘ri" }) };
  }
}

export function getRequestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}
