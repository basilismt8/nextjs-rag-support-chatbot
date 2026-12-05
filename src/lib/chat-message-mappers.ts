import { ChatApiError } from "@/lib/api/errors";
import { getChatCopy } from "@/lib/i18n/chat-copy";
import { createMessageId } from "@/lib/chat-utils";
import type { ChatResponseDto, SupportedLocale } from "@/types/chat";
import type { ChatUiError, ChatUiMessage } from "@/types/chat-ui";

/** Builds the assistant bubble for a successful turn. */
export function toAssistantMessage(response: ChatResponseDto): ChatUiMessage {
  return {
    id: createMessageId(),
    role: "assistant",
    content: response.answer,
    locale: response.locale,
    sources: response.sources,
    createdAt: new Date().toISOString(),
  };
}

/** Builds the error bubble shown in place of a failed assistant turn. */
export function toErrorMessage(
  error: unknown,
  fallbackLocale: SupportedLocale,
  originId: string
): ChatUiMessage {
  const uiError = { ...normalizeError(error, fallbackLocale), originId };
  return {
    id: createMessageId(),
    role: "assistant",
    content: "",
    createdAt: new Date().toISOString(),
    error: uiError,
  };
}

/** Maps thrown transport errors to the localized, renderable error shape. */
export function normalizeError(
  error: unknown,
  fallbackLocale: SupportedLocale
): ChatUiError {
  if (error instanceof ChatApiError) {
    const locale = error.locale ?? fallbackLocale;
    return {
      message: getChatCopy(locale).errorMessages[error.code] ?? error.message,
      code: error.code,
      status: error.status || undefined,
      locale,
    };
  }
  return {
    message: getChatCopy(fallbackLocale).errorMessages.INTERNAL_ERROR,
    code: "INTERNAL_ERROR",
    locale: fallbackLocale,
  };
}
