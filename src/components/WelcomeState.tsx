"use client";

import { getCategoryNames, type ChatCopy, type SuggestedPrompt } from "@/lib/i18n/chat-copy";
import type { SupportedLocale } from "@/types/chat";

interface WelcomeStateProps {
  copy: ChatCopy;
  uiLocale: SupportedLocale;
  disabled: boolean;
  onSelect: (prompt: SuggestedPrompt) => void;
}

export default function WelcomeState({
  copy,
  uiLocale,
  disabled,
  onSelect,
}: WelcomeStateProps) {
  const categoryNames = getCategoryNames(uiLocale);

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
                {categoryNames[prompt.category]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
