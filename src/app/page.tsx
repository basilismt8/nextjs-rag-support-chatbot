"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChatInput from "@/components/ChatInput";
import ChatWindow from "@/components/ChatWindow";
import { getChatCopy, type SuggestedPrompt } from "@/lib/chat-copy";
import { createMessageId } from "@/lib/chat-utils";
import { ChatApiError, createChatApiHandler } from "@/lib/chat-api-handler";
import {
  SUPPORT_CATEGORIES,
  type ChatResponseDto,
  type SupportedLocale,
} from "@/types/chat";
import type {
  CategorySelection,
  ChatUiError,
  ChatUiMessage,
  LocaleSelection,
} from "@/types/chat-ui";

// Steps 1–2 are done: the UI is wired to `POST /api/chat` through this handler.
// To run the UI without a backend/database, temporarily use
// `createMockChatHandler()` from `@/lib/mock-chat-handler`.
const chatHandler = createChatApiHandler();

const DEFAULT_UI_LOCALE: SupportedLocale = "en";

export default function Home() {
  const [uiLocale, setUiLocale] = useState<SupportedLocale>(DEFAULT_UI_LOCALE);
  const [localeSelection, setLocaleSelection] = useState<LocaleSelection>(
    undefined
  );
  const [category, setCategory] = useState<CategorySelection>(undefined);
  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [draft, setDraft] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const pendingMessageRef = useRef<string | null>(null);
  const copy = useMemo(() => getChatCopy(uiLocale), [uiLocale]);

  useEffect(() => {
    document.documentElement.lang = uiLocale;
  }, [uiLocale]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const requestAnswer = useCallback(
    async (text: string, requestId: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      pendingMessageRef.current = requestId;
      setIsPending(true);

      const fallbackLocale = localeSelection ?? uiLocale;

      try {
        const response = await chatHandler.send(
          {
            message: text,
            locale: localeSelection,
            category,
            uiLocale,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;

        setMessages((current) => [
          ...current,
          toAssistantMessage(response),
        ]);
      } catch (error) {
        if (controller.signal.aborted) return;
        setMessages((current) => [
          ...current,
          toErrorMessage(error, fallbackLocale, requestId),
        ]);
      } finally {
        if (pendingMessageRef.current === requestId) {
          pendingMessageRef.current = null;
          setIsPending(false);
        }
      }
    },
    [category, localeSelection, uiLocale]
  );

  const handleSend = useCallback(
    (text: string) => {
      if (isPending) return;
      const userMessage: ChatUiMessage = {
        id: createMessageId(),
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, userMessage]);
      void requestAnswer(text, userMessage.id);
    },
    [isPending, requestAnswer]
  );

  const handleRetry = useCallback(
    (errorMessageId: string) => {
      if (isPending) return;
      const failed = messages.find(
        (message) => message.id === errorMessageId && message.error
      );
      if (!failed?.error) return;
      const originId = failed.error.originId;
      const userMessage = messages.find(
        (message) => message.id === originId && message.role === "user"
      );
      if (!originId || !userMessage) return;
      setMessages((current) =>
        current.filter((message) => message.id !== errorMessageId)
      );
      void requestAnswer(userMessage.content, originId);
    },
    [isPending, messages, requestAnswer]
  );

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    pendingMessageRef.current = null;
    setIsPending(false);
  }, []);

  const handleNewChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    pendingMessageRef.current = null;
    setIsPending(false);
    setMessages([]);
    setDraft("");
  }, []);

  const handlePrompt = useCallback(
    (prompt: SuggestedPrompt) => {
      if (isPending) {
        setDraft(prompt.prompt);
        return;
      }
      handleSend(prompt.prompt);
    },
    [handleSend, isPending]
  );

  return (
    <main className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-0 sm:px-4 sm:py-6">
        <div className="flex flex-1 flex-col overflow-hidden bg-white shadow-sm sm:rounded-2xl sm:border sm:border-zinc-200 dark:bg-zinc-900 dark:sm:border-zinc-800">
          <header className="border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-lg text-white"
                >
                  🛍️
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-50">
                    {copy.headerTitle}
                  </h1>
                  <p className="flex items-center gap-1.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                    />
                    <span>{copy.statusOnline}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{copy.headerSubtitle}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <SegmentedControl
                  label={copy.languageLabel}
                  value={localeSelection ?? "auto"}
                  options={[
                    { value: "auto", label: copy.languageAuto },
                    { value: "el", label: "Ελληνικά" },
                    { value: "en", label: "English" },
                  ]}
                  onChange={(value) => {
                    if (value === "auto") {
                      setLocaleSelection(undefined);
                      return;
                    }
                    const locale = value as SupportedLocale;
                    setLocaleSelection(locale);
                    setUiLocale(locale);
                  }}
                />
                <button
                  type="button"
                  onClick={handleNewChat}
                  aria-label={copy.clearLabel}
                  title={copy.clearLabel}
                  disabled={messages.length === 0 && !isPending}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span className="hidden sm:inline">{copy.newChat}</span>
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {copy.categoryLabel}
              </span>
              <CategoryChip
                active={category === undefined}
                onClick={() => setCategory(undefined)}
              >
                {copy.categoryAll}
              </CategoryChip>
              {SUPPORT_CATEGORIES.map((value) => (
                <CategoryChip
                  key={value}
                  active={category === value}
                  onClick={() => setCategory(value)}
                >
                  {copy.categoryNames[value]}
                </CategoryChip>
              ))}
            </div>
          </header>

          <ChatWindow
            messages={messages}
            isPending={isPending}
            copy={copy}
            uiLocale={uiLocale}
            onRetry={handleRetry}
            welcome={
              <WelcomeState
                copy={copy}
                disabled={isPending}
                onSelect={handlePrompt}
              />
            }
          />

          <ChatInput
            onSend={handleSend}
            onStop={handleStop}
            isLoading={isPending}
            placeholder={copy.inputPlaceholder}
            sendLabel={copy.send}
            stopLabel={copy.stop}
            characterCountLabel={copy.characterCount}
            limitReachedLabel={copy.characterLimitReached}
            draft={draft}
            onDraftChange={setDraft}
          />
        </div>
        <p className="px-4 py-2 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
          {copy.disclaimer}
        </p>
      </div>
    </main>
  );
}

interface SegmentedControlProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

function SegmentedControl({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-lg border border-zinc-300 p-0.5 dark:border-zinc-700"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={[
              "rounded-md px-2 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500",
              active
                ? "bg-indigo-600 text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500",
        active
          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
          : "border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function WelcomeState({
  copy,
  disabled,
  onSelect,
}: {
  copy: ReturnType<typeof getChatCopy>;
  disabled: boolean;
  onSelect: (prompt: SuggestedPrompt) => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center py-6 text-center">
      <span
        aria-hidden="true"
        className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl dark:bg-indigo-500/15"
      >
        💬
      </span>
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        {copy.welcomeTitle}
      </h2>
      <p className="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
        {copy.welcomeBody}
      </p>
      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
        {copy.suggestedTitle}
      </h3>
      <ul className="mt-3 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {copy.suggestedPrompts.map((prompt) => (
          <li key={prompt.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(prompt)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-left text-sm text-zinc-700 transition hover:border-indigo-400 hover:bg-indigo-50/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-500/10"
            >
              <span className="block font-medium">{prompt.label}</span>
              <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                {copy.categoryNames[prompt.category]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function toAssistantMessage(response: ChatResponseDto): ChatUiMessage {
  return {
    id: createMessageId(),
    role: "assistant",
    content: response.answer,
    locale: response.locale,
    sources: response.sources,
    createdAt: new Date().toISOString(),
  };
}

function toErrorMessage(
  error: unknown,
  fallbackLocale: SupportedLocale,
  originId: string
): ChatUiMessage {
  const uiError = { ...normalizeError(error, fallbackLocale), originId };
  return {
    id: createMessageId(),
    role: "assistant",
    content: "",
    createdAt: new Date().toISOString(),
    error: uiError,
  };
}

function normalizeError(
  error: unknown,
  fallbackLocale: SupportedLocale
): ChatUiError {
  if (error instanceof ChatApiError) {
    const locale = error.locale ?? fallbackLocale;
    return {
      message:
        getChatCopy(locale).errorMessages[error.code] ?? error.message,
      code: error.code,
      status: error.status || undefined,
      locale,
    };
  }
  return {
    message: getChatCopy(fallbackLocale).errorMessages.INTERNAL_ERROR,
    code: "INTERNAL_ERROR",
    locale: fallbackLocale,
  };
}