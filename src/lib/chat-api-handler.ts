import {
  isSupportedLocale,
  type ChatErrorCode,
  type ChatErrorResponseDto,
  type ChatRequestDto,
  type ChatResponseDto,
  type SupportedLocale,
} from "@/types/chat";
import type { ChatHandler, ChatTurnInput } from "@/types/chat-ui";

const CHAT_ENDPOINT = "/api/chat";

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

/** Thrown by `createChatApiHandler` for both transport and HTTP failures. */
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

export interface ChatApiHandlerOptions {
  /** Defaults to `/api/chat`. */
  endpoint?: string;
  /** Injectable for tests; defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
}

/**
 * Talks to `POST /api/chat` and adapts its responses to the `ChatHandler`
 * contract the UI depends on.
 */
export function createChatApiHandler(
  options: ChatApiHandlerOptions = {}
): ChatHandler {
  const { endpoint = CHAT_ENDPOINT, fetchImpl = fetch } = options;

  return {
    async send(input, signal) {
      const locale = input.locale ?? input.uiLocale ?? "en";
      const body = buildRequestBody(input);

      let response: Response;
      try {
        response = await fetchImpl(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "Accept-Language": acceptLanguage(input),
          },
          body: JSON.stringify(body),
          signal,
          cache: "no-store",
        });
      } catch (error) {
        if (isAbortError(error, signal)) {
          throw error;
        }
        throw new ChatApiError(
          "NETWORK_ERROR",
          "Could not reach the support service. Check your connection and try again.",
          0,
          locale
        );
      }

      const payload = await readJson(response);

      if (!response.ok) {
        throw toApiError(payload, response.status, locale);
      }

      return toResponseDto(payload, locale);
    },
  };
}

function buildRequestBody(input: ChatTurnInput): ChatRequestDto {
  const body: ChatRequestDto = { message: input.message };
  if (input.category) {
    body.category = input.category;
  }
  if (input.locale) {
    body.locale = input.locale;
  }
  return body;
}

function acceptLanguage(input: ChatTurnInput): string {
  const locale = input.uiLocale ?? input.locale;
  return locale === "el" ? "el-GR,el;q=0.9,en;q=0.5" : "en-US,en;q=0.9";
}

async function readJson(response: Response): Promise<unknown> {
  const raw = await response.text().catch(() => "");
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function toApiError(
  payload: unknown,
  status: number,
  fallbackLocale: SupportedLocale
): ChatApiError {
  if (isErrorResponse(payload)) {
    const locale = isSupportedLocale(payload.locale)
      ? payload.locale
      : fallbackLocale;
    return new ChatApiError(
      isChatErrorCode(payload.code) ? payload.code : codeForStatus(status),
      payload.error.trim() || defaultMessageForStatus(status),
      status,
      locale
    );
  }

  return new ChatApiError(
    codeForStatus(status),
    defaultMessageForStatus(status),
    status,
    fallbackLocale
  );
}

function toResponseDto(
  payload: unknown,
  fallbackLocale: SupportedLocale
): ChatResponseDto {
  if (
    !payload ||
    typeof payload !== "object" ||
    typeof (payload as ChatResponseDto).answer !== "string"
  ) {
    throw new ChatApiError(
      "INTERNAL_ERROR",
      "The support service returned an unexpected response.",
      500,
      fallbackLocale
    );
  }

  const candidate = payload as Partial<ChatResponseDto>;
  const locale = isSupportedLocale(candidate.locale)
    ? candidate.locale
    : fallbackLocale;

  return {
    answer: candidate.answer ?? "",
    locale,
    sources: Array.isArray(candidate.sources)
      ? candidate.sources.filter(isSourceCitation)
      : [],
  };
}

function isSourceCitation(value: unknown): value is ChatResponseDto["sources"][number] {
  if (!value || typeof value !== "object") {
    return false;
  }
  const source = value as Record<string, unknown>;
  return (
    typeof source.id === "number" &&
    typeof source.slug === "string" &&
    typeof source.title === "string" &&
    typeof source.category === "string" &&
    typeof source.similarity === "number"
  );
}

function isErrorResponse(value: unknown): value is ChatErrorResponseDto {
  if (!value || typeof value !== "object") {
    return false;
  }
  const body = value as Record<string, unknown>;
  return typeof body.error === "string" && typeof body.code === "string";
}

function codeForStatus(status: number): ChatErrorCode {
  if (status === 400 || status === 413) return "INVALID_BODY";
  if (status === 401 || status === 403) return "AI_SERVICE_UNAUTHORIZED";
  if (status === 503) return "AI_SERVICE_UNAVAILABLE";
  return "INTERNAL_ERROR";
}

function defaultMessageForStatus(status: number): string {
  if (status === 400 || status === 413) {
    return "The request was rejected as invalid.";
  }
  if (status === 401 || status === 403) {
    return "The support service is not authorized.";
  }
  if (status === 503) {
    return "The support service is temporarily unavailable.";
  }
  return "The support service hit an unexpected error.";
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) {
    return true;
  }
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: string }).name === "AbortError"
  );
}
