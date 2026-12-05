import type { ChatErrorCode, SupportedLocale } from "@/types/chat";

const ERROR_CODES: readonly ChatErrorCode[] = [
  "INVALID_JSON",
  "INVALID_BODY",
  "INVALID_MESSAGE",
  "MESSAGE_TOO_LONG",
  "INVALID_CATEGORY",
  "INVALID_LIMIT",
  "INVALID_LOCALE",
  "CONFIGURATION_ERROR",
  "DATABASE_UNAVAILABLE",
  "AI_SERVICE_UNAVAILABLE",
  "AI_SERVICE_UNAUTHORIZED",
  "INTERNAL_ERROR",
];

export function isChatErrorCode(value: unknown): value is ChatErrorCode {
  return (
    typeof value === "string" &&
    (ERROR_CODES as readonly string[]).includes(value)
  );
}

/**
 * Shared failure shape for every chat transport: the UI maps it to localized
 * copy via `normalizeError` without knowing whether the answer came over HTTP
 * or from the mock client.
 */
export class ChatApiError extends Error {
  readonly code: ChatErrorCode | "NETWORK_ERROR";
  readonly status: number;
  readonly locale: SupportedLocale;

  constructor(
    code: ChatErrorCode | "NETWORK_ERROR",
    message: string,
    status: number,
    locale: SupportedLocale
  ) {
    super(message);
    this.name = "ChatApiError";
    this.code = code;
    this.status = status;
    this.locale = locale;
  }
}
