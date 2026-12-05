import SourceBadges from "@/components/SourceBadges";
import { formatTimestamp } from "@/lib/chat-utils";
import type { SupportCategory } from "@/types/chat";
import type { ChatUiMessage } from "@/types/chat-ui";

export interface MessageBubbleCopy {
  userLabel: string;
  assistantLabel: string;
  sourcesTitle: string;
  similarityLabel: string;
  retry: string;
  errorTitles: Record<string, string>;
}

interface MessageBubbleProps {
  message: ChatUiMessage;
  copy: MessageBubbleCopy;
  uiLocale: string;
  /** Localized category names for the answer language, resolved by the list. */
  categoryNames: Record<SupportCategory, string>;
  onRetry: (errorMessageId: string) => void;
}

export default function MessageBubble({
  message,
  copy,
  uiLocale,
  categoryNames,
  onRetry,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const timestamp = formatTimestamp(message.createdAt, uiLocale);
  const errorTitle = message.error
    ? (copy.errorTitles[message.error.code] ?? copy.errorTitles.INTERNAL_ERROR)
    : null;

  return (
    <article
      className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
      aria-label={isUser ? copy.userLabel : copy.assistantLabel}
    >
      {message.content ? (
        <div
          className={[
            "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[75%]",
            isUser
              ? "rounded-br-md bg-indigo-600 text-white"
              : "rounded-bl-md border border-zinc-200 bg-white text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100",
          ].join(" ")}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          {!isUser && message.sources && message.sources.length > 0 && (
            <SourceBadges
              sources={message.sources}
              title={copy.sourcesTitle}
              similarityLabel={copy.similarityLabel}
              categoryNames={categoryNames}
            />
          )}
        </div>
      ) : null}

      {message.error && (
        <div
          role="alert"
          className="mt-2 flex max-w-[85%] flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 sm:max-w-[75%] dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold">{errorTitle}</span>
            {message.error.status ? (
              <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-red-500/20">
                {message.error.status}
              </span>
            ) : null}
          </div>
          <p className="break-words">{message.error.message}</p>
          {message.error.originId ? (
            <button
              type="button"
              onClick={() => onRetry(message.id)}
              className="self-start rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              {copy.retry}
            </button>
          ) : null}
        </div>
      )}

      <time
        dateTime={message.createdAt}
        className="mt-1 px-1 text-[11px] text-zinc-400 dark:text-zinc-500"
      >
        {timestamp}
      </time>
    </article>
  );
}
