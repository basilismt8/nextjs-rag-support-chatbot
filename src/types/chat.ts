export type SupportedLocale = "el" | "en";

export type SupportCategory =
  | "returns"
  | "shipping"
  | "payments"
  | "warranty";

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ["el", "en"];

export const SUPPORT_CATEGORIES: readonly SupportCategory[] = [
  "returns",
  "shipping",
  "payments",
  "warranty",
];

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return (
    typeof value === "string" &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value)
  );
}

export function isSupportCategory(value: unknown): value is SupportCategory {
  return (
    typeof value === "string" &&
    (SUPPORT_CATEGORIES as readonly string[]).includes(value)
  );
}

export interface ChatRequestDto {
  message: string;
  category?: SupportCategory;
  limit?: number;
  locale?: SupportedLocale;
}

export interface SourceCitation {
  id: number;
  slug: string;
  title: string;
  category: string;
  similarity: number;
}

export interface ChatResponseDto {
  answer: string;
  locale: SupportedLocale;
  sources: SourceCitation[];
}

export type ChatErrorCode =
  | "INVALID_JSON"
  | "INVALID_BODY"
  | "INVALID_MESSAGE"
  | "MESSAGE_TOO_LONG"
  | "INVALID_CATEGORY"
  | "INVALID_LIMIT"
  | "INVALID_LOCALE"
  | "CONFIGURATION_ERROR"
  | "DATABASE_UNAVAILABLE"
  | "AI_SERVICE_UNAVAILABLE"
  | "AI_SERVICE_UNAUTHORIZED"
  | "INTERNAL_ERROR";

export interface ChatErrorResponseDto {
  error: string;
  code: ChatErrorCode;
  locale: SupportedLocale;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  locale?: SupportedLocale;
  sources?: SourceCitation[];
  createdAt: string;
}