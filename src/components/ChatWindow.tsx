"use client";

import { useEffect, useRef, type ReactNode } from "react";
import SourceBadges from "@/components/SourceBadges";
import { getChatCopy, type ChatCopy } from "@/lib/chat-copy";
import { formatTimestamp } from "@/lib/chat-utils";
import type { ChatUiMessage } from "@/types/chat-ui";

interface ChatWindowProps {
  messages: ChatUiMessage[];
  isPending: boolean;
  copy: ChatCopy;
  uiLocale: string;
  /** Shown instead of the thread when there are no messages yet. */
  welcome: ReactNode;
  onRetry: (errorMessageId: string) => void;
}

export default function ChatWindow({
  messages,
  isPending,
  copy,
  uiLocale,
  welcome,
  onRetry,
}: ChatWindowProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const isEmpty = messages.length === 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isPending]);

  return (
    <div
      className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
      role="log"
      aria-live="polite"
      aria-busy={isPending}
    >
      {isEmpty ? (
        welcome
      ) : (
        <ol className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {messages.map((message) => (
            <li key={message.id}>
              <MessageBubble
                message={message}
                copy={copy}
                uiLocale={uiLocale}
                onRetry={onRetry}
              />
            </li>
          ))}
          {isPending && (
            <li>
              <TypingIndicator
                label={copy.typing}
                assistantLabel={copy.assistantLabel}
              />
            </li>
          )}
        </ol>
      )}
      <div ref={endRef} aria-hidden="true" />
    </div>
  );
}

interface MessageBubbleProps {
  message: ChatUiMessage;
  copy: ChatCopy;
  uiLocale: string;
  onRetry: (errorMessageId: string) => void;
}

function MessageBubble({
  message,
  copy,
  uiLocale,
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
              categoryNames={getChatCopy(message.locale ?? "en").categoryNames}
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

function TypingIndicator({
  label,
  assistantLabel,
}: {
  label: string;
  assistantLabel: string;
}) {
  return (
    <div
      className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-zinc-200 bg-white px-4 py-3 text-zinc-500 shadow-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
      aria-label={label}
    >
      <span className="sr-only">{`${assistantLabel}: ${label}`}</span>
      <span className="flex gap-1" aria-hidden="true">
        <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-current" />
      </span>
      <span aria-hidden="true" className="text-xs">
        {label}
      </span>
    </div>
  );
}