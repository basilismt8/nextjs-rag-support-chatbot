import {
  SUPPORT_CATEGORIES,
  isSupportCategory,
  type SupportCategory,
} from "@/types/chat";
import { MAX_MESSAGE_LENGTH } from "@/types/chat-ui";

export type MessageValidation =
  | { ok: true; value: string }
  | { ok: false; reason: "empty" | "too-long" };

/**
 * Mirrors the backend rules in `src/app/api/chat/validation.ts`: trim, reject
 * whitespace-only input, and count Unicode code points (not UTF-16 units).
 */
export function validateOutgoingMessage(raw: string): MessageValidation {
  const value = raw.trim();
  if (!value) {
    return { ok: false, reason: "empty" };
  }
  if (countCodePoints(value) > MAX_MESSAGE_LENGTH) {
    return { ok: false, reason: "too-long" };
  }
  return { ok: true, value };
}

export function countCodePoints(text: string): number {
  return [...text].length;
}

export function formatSimilarity(similarity: number): string {
  const normalized = similarity > 1 ? similarity / 100 : similarity;
  return `${Math.round(Math.min(Math.max(normalized, 0), 1) * 100)}%`;
}

export function formatTimestamp(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function createMessageId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Resolves a citation's category to its localized name, falling back to the raw value. */
export function resolveCategoryLabel(
  category: string,
  names: Record<SupportCategory, string>
): string {
  return isSupportCategory(category) ? names[category] : category;
}

/** All category chips in display order, each with its localized label. */
export function getCategoryOptions(
  names: Record<SupportCategory, string>
): { value: SupportCategory; label: string }[] {
  return SUPPORT_CATEGORIES.map((value) => ({
    value,
    label: names[value],
  }));
}
