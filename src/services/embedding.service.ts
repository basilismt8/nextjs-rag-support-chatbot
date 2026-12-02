import { GoogleGenAI } from "@google/genai";
import { AppError } from "@/services/errors";

export function isRetryableAiError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const err = error as {
    status?: unknown;
    code?: unknown;
    name?: unknown;
    message?: unknown;
    error?: { code?: unknown; status?: unknown };
  };

  const candidates = [err.status, err.code, err.error?.code, err.error?.status];
  for (const candidate of candidates) {
    if (typeof candidate === "number" && isRetryableStatus(candidate)) {
      return true;
    }
  }

  if (err.name === "APIConnectionError") return true;

  return (
    typeof err.message === "string" &&
    (err.message.includes("503") ||
      err.message.includes("UNAVAILABLE") ||
      err.message.includes("429"))
  );
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 503 || status === 504;
}

export function describeAiError(error: unknown): string {
  const err = error as { status?: unknown; name?: unknown; message?: unknown };
  const status = typeof err.status === "number" ? err.status : undefined;
  const name = typeof err.name === "string" ? err.name : "Error";
  return status !== undefined
    ? `${name} (status ${status})`
    : `${name}: ${typeof err.message === "string" ? err.message.slice(0, 300) : "unknown"}`;
}

export class EmbeddingService {
  private readonly model = "gemini-embedding-001";
  private readonly dimensions = 768;
  private ai: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (!this.ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new AppError(
          "CONFIGURATION_ERROR",
          500,
          "Server is missing required configuration."
        );
      }
      this.ai = new GoogleGenAI({ apiKey });
    }
    return this.ai;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async embedText(text: string): Promise<number[]> {
    const cleanText = text.trim();
    if (!cleanText) {
      throw new Error("Cannot generate embedding for empty text.");
    }

    const ai = this.getClient();
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.embedContent({
          model: this.model,
          contents: cleanText,
          config: {
            outputDimensionality: this.dimensions,
          },
        });

        const values = response.embeddings?.[0]?.values;

        if (!values || values.length !== this.dimensions) {
          throw new Error(
            `Unexpected embedding length: expected ${this.dimensions}, got ${values?.length ?? 0}`
          );
        }

        return values;
      } catch (error) {
        const canRetry = attempt < maxAttempts && isRetryableAiError(error);
        if (!canRetry) {
          console.error(
            `Gemini embedding failed (attempt ${attempt}/${maxAttempts}): ${describeAiError(error)}`
          );
          throw error;
        }
        console.warn(
          `Gemini embedding retry ${attempt}/${maxAttempts - 1}: ${describeAiError(error)}`
        );
        await this.sleep(400 * attempt);
      }
    }

    throw new Error("Failed to generate embedding after retries.");
  }
}