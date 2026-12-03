import type {
  ChatErrorCode,
  ChatErrorResponseDto,
  ChatRequestDto,
  SupportedLocale,
  SupportCategory,
} from "@/types/chat";
import {
  isSupportCategory,
  isSupportedLocale,
} from "@/types/chat";

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_BODY_BYTES = 16 * 1024;
const MAX_JSON_CHARS = MAX_BODY_BYTES; // avoids an unbounded read before size validation
const MIN_LIMIT = 1;
const MAX_LIMIT = 10;

export type ValidationFailure = {
  ok: false;
  status: 400 | 413;
  code: ChatErrorCode;
  error: string;
};

export type ValidationSuccess = {
  ok: true;
  payload: ChatRequestDto;
  // Locale for error responses, including the explicit `locale` if supplied.
  locale?: SupportedLocale;
};

export type ValidationResult = ValidationFailure | ValidationSuccess;

const ALLOWED_KEYS = new Set(["message", "category", "limit", "locale"]);

function fail(
  code: ChatErrorCode,
  error: string,
  status: 400 | 413 = 400
): ValidationFailure {
  return { ok: false, status, code, error };
}

export async function readJsonBody(request: Request): Promise<
  { ok: true; body: unknown } | ValidationFailure
> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/([\w.+-]*\+)?json\b/i.test(contentType.trim())) {
    return fail(
      "INVALID_BODY",
      "Content-Type must be application/json.",
      400
    );
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return fail("INVALID_BODY", "Request body is too large.", 413);
  }

  const raw = await request.text().catch(() => null);
  if (raw === null) {
    return fail("INVALID_BODY", "Could not read request body.");
  }

  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES || raw.length > MAX_JSON_CHARS) {
    return fail("INVALID_BODY", "Request body is too large.", 413);
  }

  try {
    return { ok: true, body: JSON.parse(raw) };
  } catch {
    return fail("INVALID_JSON", "Invalid JSON request body.");
  }
}

export function validateChatRequest(body: unknown): ValidationResult {  
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail("INVALID_BODY", "Request body must be a JSON object.");
  }

  const raw = body as Record<string, unknown>;

  const unknownKeys = Object.keys(raw).filter((key) => !ALLOWED_KEYS.has(key));
  if (unknownKeys.length > 0) {
    return fail(
      "INVALID_BODY",
      `Unknown field(s): ${unknownKeys.join(", ")}. Allowed: message, category, limit, locale.`
    );
  }

  let category: SupportCategory | undefined;
  if (raw.category !== undefined && raw.category !== null) {
    if (!isSupportCategory(raw.category)) {
      return fail(
        "INVALID_CATEGORY",
        "Invalid 'category'. Allowed values: returns, shipping, payments, warranty."
      );
    }
    category = raw.category;
  }

  let limit: number | undefined;
  if (raw.limit !== undefined && raw.limit !== null) {
    if (
      typeof raw.limit !== "number" ||
      !Number.isInteger(raw.limit) ||
      raw.limit < MIN_LIMIT ||
      raw.limit > MAX_LIMIT
    ) {
      return fail(
        "INVALID_LIMIT",
        `Field 'limit' must be an integer between ${MIN_LIMIT} and ${MAX_LIMIT}.`
      );
    }
    limit = raw.limit;
  }

  // Validate the message first so an invalid `locale` can still answer in the
  // detected language of the message itself.
  if (raw.message === undefined || raw.message === null) {
    return fail(
      "INVALID_MESSAGE",
      "Field 'message' is required and must be a non-empty string."
    );
  }

  if (typeof raw.message !== "string") {
    return fail("INVALID_MESSAGE", "Field 'message' must be a string.");
  }

  const message = raw.message.trim();
  if (!message) {
    return fail(
      "INVALID_MESSAGE",
      "Field 'message' must not be empty or whitespace only."
    );
  }

  // Count code points (not UTF-16 units) so Greek text is measured fairly.
  if ([...message].length > MAX_MESSAGE_LENGTH) {
    return fail(
      "MESSAGE_TOO_LONG",
      `Field 'message' must not exceed ${MAX_MESSAGE_LENGTH} characters.`
    );
  }

  let explicitLocale: SupportedLocale | undefined;
  if (raw.locale !== undefined && raw.locale !== null) {
    if (!isSupportedLocale(raw.locale)) {
      return fail(
        "INVALID_LOCALE",
        "Invalid 'locale'. Allowed values: el, en."
      );
    }
    explicitLocale = raw.locale;
  }

  return {
    ok: true,
    locale: explicitLocale,
    payload: {
      message,
      ...(category ? { category } : {}),
      ...(limit ? { limit } : {}),
      ...(explicitLocale ? { locale: explicitLocale } : {}),
    },
  };
}

export function buildErrorBody(
  code: ChatErrorCode,
  error: string,
  locale: SupportedLocale
): ChatErrorResponseDto {
  return { error, code, locale };
}
