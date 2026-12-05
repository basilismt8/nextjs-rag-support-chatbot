"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import MessageBubble from "@/components/MessageBubble";
import TypingIndicator from "@/components/TypingIndicator";
import { getCategoryNames, type ChatCopy } from "@/lib/i18n/chat-copy";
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

  // Localized category names are keyed by answer locale; resolve each once per
  // render instead of calling the dictionary lookup inside row renders.
  const categoryNamesByLocale = useMemo(
    () => ({
      en: getCategoryNames("en"),
      el: getCategoryNames("el"),
    }),
    []
  );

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
                categoryNames={categoryNamesByLocale[message.locale ?? "en"]}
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
