import type { ChatErrorCode } from "@/types/chat";

export class AppError extends Error {
  constructor(
    readonly code: ChatErrorCode,
    readonly status: 400 | 500 | 503,
    message: string,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = "AppError";
  }
}

/**
 * Normalises unknown failures thrown by the RAG pipeline into an error that
 * carries a safe client-facing code/status. Internal details are preserved on
 * the error only for server-side logging.
 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const err = (error ?? {}) as {
    status?: unknown;
    code?: unknown;
    errno?: unknown;
    name?: unknown;
    message?: unknown;
  };

  const status = typeof err.status === "number" ? err.status : undefined;
  const message = typeof err.message === "string" ? err.message : "";

  if (message.includes("environment variable")) {
    return new AppError(
      "CONFIGURATION_ERROR",
      500,
      "Server is missing required configuration.",
      { cause: error }
    );
  }

  if (isDatabaseError(err, message)) {
    return new AppError(
      "DATABASE_UNAVAILABLE",
      503,
      "The knowledge base is temporarily unavailable.",
      { cause: error }
    );
  }

  if (status === 401 || status === 403) {
    return new AppError(
      "AI_SERVICE_UNAUTHORIZED",
      500,
      "The AI service credentials are invalid.",
      { cause: error }
    );
  }

  if (
    status === 429 ||
    (status !== undefined && status >= 500) ||
    err.name === "APIConnectionError"
  ) {
    return new AppError(
      "AI_SERVICE_UNAVAILABLE",
      503,
      "The AI service is temporarily unavailable. Please try again shortly.",
      { cause: error }
    );
  }

  return new AppError("INTERNAL_ERROR", 500, "Internal server error.", {
    cause: error,
  });
}

const PG_CONNECTIVITY_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "57P01", // admin_shutdown
]);

function isDatabaseError(
  err: { name?: unknown; code?: unknown; errno?: unknown },
  message: string
): boolean {
  if (err.name === "PoolExhaustedError") return true;
  if (message.includes("timeout exceeded when trying to connect")) return true;
  if (message.includes("Query read timeout")) return true;

  const code = typeof err.code === "string" ? err.code : undefined;
  if (code && (PG_CONNECTIVITY_CODES.has(code) || code.startsWith("08"))) {
    return true; // 08xxx = SQLSTATE connection exceptions
  }

  const errno = typeof err.errno === "string" ? err.errno : undefined;
  return errno !== undefined && PG_CONNECTIVITY_CODES.has(errno);
}
