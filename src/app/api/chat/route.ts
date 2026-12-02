import { NextResponse } from "next/server";
import { RagService } from "@/services/rag.service";
import { toAppError } from "@/services/errors";
import type { ChatResponseDto } from "@/types/chat";
import {
  buildErrorBody,
  readJsonBody,
  validateChatRequest,
} from "./validation";

const ragService = new RagService();

export async function POST(request: Request) {
  let requestedLocale: "el" | "en" = headerLocale(request);

  try {
    const parsedBody = await readJsonBody(request);
    if (!parsedBody.ok) {
      return NextResponse.json(
        buildErrorBody(parsedBody.code, parsedBody.error, requestedLocale),
        { status: parsedBody.status }
      );
    }

    const validation = validateChatRequest(parsedBody.body);
    if (!validation.ok) {
      return NextResponse.json(
        buildErrorBody(validation.code, validation.error, requestedLocale),
        { status: validation.status }
      );
    }

    const { payload } = validation;
    const locale =
      payload.locale ?? ragService.detectLocale(payload.message);
    requestedLocale = locale;

    const result = await ragService.answerQuestion({
      question: payload.message,
      category: payload.category,
      limit: payload.limit,
      locale,
    });

    const response: ChatResponseDto = result;
    return NextResponse.json(response, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const appError = toAppError(error);

    console.error(
      `POST /api/chat failed [${appError.code}]:`,
      appError.cause ?? appError.message
    );

    return NextResponse.json(
      buildErrorBody(appError.code, appError.message, requestedLocale),
      { status: appError.status }
    );
  }
}

/**
 * Lets validation errors answer in the caller's language when no explicit
 * `locale` was supplied, e.g. via `Accept-Language: el-GR,el;q=0.9`.
 */
function headerLocale(request: Request): "el" | "en" {
  const header = request.headers.get("accept-language") ?? "";
  return /(^|[,\s])el\b/i.test(header) ? "el" : "en";
}
