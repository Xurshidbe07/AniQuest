/** O‘yin API javoblaridagi xatolarni o‘qish uchun klient yordamchilari. */

export const API_ERROR_KEYS = [
  "generic",
  "network",
  "unauthorized",
  "forbidden",
  "notFound",
  "rateLimited",
  "sessionExpired",
  "sessionFinished",
  "roundMismatch",
  "roundAlreadyAnswered",
  "invalidInput",
  "loginRequired",
  "dailyAlreadyPlayed",
  "dailyNotReady",
  "noQuestions",
  "noCharacters",
  "noOpenings",
  "demoDisabled",
  "invalidCredentials",
  "claimFailed",
  "reportFailed",
  "hintLimit",
  "tooManyRequests",
] as const;

export type ApiErrorKey = (typeof API_ERROR_KEYS)[number];

export function apiErrorKey(code: string | null | undefined): ApiErrorKey {
  return code && (API_ERROR_KEYS as readonly string[]).includes(code)
    ? (code as ApiErrorKey)
    : "generic";
}

export function parseApiError(payload: unknown): { code: ApiErrorKey; message: string | null } {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: unknown }).error;
    if (error && typeof error === "object") {
      const code = (error as { code?: unknown }).code;
      const message = (error as { message?: unknown }).message;
      return {
        code: apiErrorKey(typeof code === "string" ? code : null),
        message: typeof message === "string" && message.length > 0 ? message : null,
      };
    }
  }
  return { code: "generic", message: null };
}

export async function readJsonSafe(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
