import type { ApiErrorCode } from "@/lib/api/response";

/** O‘yin yadrosi xatosi — API route uni tegishli HTTP statusga aylantiradi. */
export class GameError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, status = 400, message?: string) {
    super(message ?? code);
    this.name = "GameError";
    this.code = code;
    this.status = status;
  }
}

export function isGameError(error: unknown): error is GameError {
  return error instanceof GameError;
}
