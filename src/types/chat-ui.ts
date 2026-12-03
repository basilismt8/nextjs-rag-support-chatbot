import type {
  ChatErrorCode,
  ChatMessage,
  ChatResponseDto,
  SupportedLocale,
  SupportCategory,
} from "./chat";

export const MAX_MESSAGE_LENGTH = 1000;

/** `undefined` means "Auto": let the backend detect the language. */
export type LocaleSelection = SupportedLocale | undefined;

/** `undefined` means "All categories". */
export type CategorySelection = SupportCategory | undefined;

export interface ChatUiMessage extends ChatMessage {
  /** Present when the assistant turn failed; the user message can be retried. */
  error?: ChatUiError;
}

export interface ChatUiError {
  message: string;
  /** Id of the user message that failed, so Retry can resend it. */
  originId?: string;
  code: ChatErrorCode | "NETWORK_ERROR";
  status?: number;
  locale: SupportedLocale;
}

export interface ChatTurnInput {
  message: string;
  locale: LocaleSelection;
  category: CategorySelection;
  /** Active UI language, used for `Accept-Language` and error fallbacks. */
  uiLocale?: SupportedLocale;
}

/**
 * Contract for the chat backend. The UI only depends on this interface, so the
 * mock adapter can be swapped for a real `POST /api/chat` client later.
 */
export interface ChatHandler {
  send(input: ChatTurnInput, signal?: AbortSignal): Promise<ChatResponseDto>;
}

