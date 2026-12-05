import { isSupportedLocale } from "@/types/chat";
import type {
  ChatErrorResponseDto,
  ChatRequestDto,
  ChatResponseDto,
  SupportedLocale,
} from "@/types/chat";
import type { ChatHandler, ChatTurnInput } from "@/types/chat-ui";
import { ChatApiError, isChatErrorCode } from "./errors";
import { createMockChatClient } from "./chat-mock-client";

const CHAT_ENDPOINT = "/api/chat";

/**
 * The single transport switch in the frontend.
 *
 * TODO: Wire to POST /api/chat — the HTTP client is implemented and is the
 * default. `"mock"` remains available for offline UI work (no database or AI
 * provider) and needs no component changes to toggle.
 */
const TRANSPORT: ChatTransport = "live";

export type ChatTransport = "live" | "mock";

export interface ChatClientOptions {
  /** Defaults to `/api/chat`. */
  endpoint?: string;
  /** Injectable for tests; defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Defaults to the module-level `TRANSPORT`. */
  transport?: ChatTransport;
}

/**
 * Creates the handler the UI calls and picks the transport. Every component
 * depends only on the returned `ChatHandler` contract.
 */
export function createChatClient(options: ChatClientOptions = {}): ChatHandler {
  const { transport = TRANSPORT, ...transportOptions } = options;
  return transport === "mock"
    ? createMockChatClient()
    : createHttpChatClient(transportOptions);
}

/** Talks to `POST /api/chat` and adapts its responses to `ChatHandler`. */
export function createHttpChatClient(
  options: Omit<ChatClientOptions, "transport"> = {}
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

function isSourceCitation(
  value: unknown
): value is ChatResponseDto["sources"][number] {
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

function codeForStatus(status: number): ChatApiError["code"] {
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
