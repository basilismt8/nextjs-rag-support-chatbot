"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createChatClient } from "@/lib/api/chat-client";
import { getChatCopy, type SuggestedPrompt } from "@/lib/i18n/chat-copy";
import {
  toAssistantMessage,
  toErrorMessage,
} from "@/lib/chat-message-mappers";
import { createMessageId } from "@/lib/chat-utils";
import type { SupportedLocale } from "@/types/chat";
import type {
  CategorySelection,
  ChatUiMessage,
  LocaleSelection,
} from "@/types/chat-ui";

// The UI depends only on the `ChatHandler` contract; transport details stay in
// the API adapter.
const chatClient = createChatClient();

const DEFAULT_UI_LOCALE: SupportedLocale = "en";

export interface ChatSession {
  messages: ChatUiMessage[];
  isPending: boolean;
  draft: string;
  uiLocale: SupportedLocale;
  localeSelection: LocaleSelection;
  category: CategorySelection;
  copy: ReturnType<typeof getChatCopy>;
  setDraft: (value: string) => void;
  selectLocale: (locale: LocaleSelection) => void;
  selectCategory: (category: CategorySelection) => void;
  handleSend: (text: string) => void;
  handleRetry: (errorMessageId: string) => void;
  handleStop: () => void;
  handleNewChat: () => void;
  handlePrompt: (prompt: SuggestedPrompt) => void;
}

/** Owns the conversation state and the request lifecycle for the chat page. */
export function useChatSession(): ChatSession {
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
        const response = await chatClient.send(
          {
            message: text,
            locale: localeSelection,
            category,
            uiLocale,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;

        setMessages((current) => [...current, toAssistantMessage(response)]);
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

  const selectLocale = useCallback((locale: LocaleSelection) => {
    setLocaleSelection(locale);
    if (locale) {
      setUiLocale(locale);
    }
  }, []);

  return {
    messages,
    isPending,
    draft,
    uiLocale,
    localeSelection,
    category,
    copy,
    setDraft,
    selectLocale,
    selectCategory: setCategory,
    handleSend,
    handleRetry,
    handleStop,
    handleNewChat,
    handlePrompt,
  };
}
