"use client";

import CategoryChip from "@/components/CategoryChip";
import ChatInput from "@/components/ChatInput";
import ChatWindow from "@/components/ChatWindow";
import SegmentedControl from "@/components/SegmentedControl";
import WelcomeState from "@/components/WelcomeState";
import { useChatSession } from "@/hooks/useChatSession";
import { getCategoryOptions } from "@/lib/chat-utils";
import { isSupportedLocale } from "@/types/chat";
import type { LocaleSelection } from "@/types/chat-ui";

export default function Home() {
  const session = useChatSession();
  const { copy, uiLocale, localeSelection, category } = session;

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
                  onChange={(value) =>
                    session.selectLocale(toLocaleSelection(value))
                  }
                />
                <button
                  type="button"
                  onClick={session.handleNewChat}
                  aria-label={copy.clearLabel}
                  title={copy.clearLabel}
                  disabled={session.messages.length === 0 && !session.isPending}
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
                onClick={() => session.selectCategory(undefined)}
              >
                {copy.categoryAll}
              </CategoryChip>
              {getCategoryOptions(copy.categoryNames).map((option) => (
                <CategoryChip
                  key={option.value}
                  active={category === option.value}
                  onClick={() => session.selectCategory(option.value)}
                >
                  {option.label}
                </CategoryChip>
              ))}
            </div>
          </header>

          <ChatWindow
            messages={session.messages}
            isPending={session.isPending}
            copy={copy}
            uiLocale={uiLocale}
            onRetry={session.handleRetry}
            welcome={
              <WelcomeState
                copy={copy}
                uiLocale={uiLocale}
                disabled={session.isPending}
                onSelect={session.handlePrompt}
              />
            }
          />

          <ChatInput
            onSend={session.handleSend}
            onStop={session.handleStop}
            isLoading={session.isPending}
            placeholder={copy.inputPlaceholder}
            sendLabel={copy.send}
            stopLabel={copy.stop}
            characterCountLabel={copy.characterCount}
            limitReachedLabel={copy.characterLimitReached}
            draft={session.draft}
            onDraftChange={session.setDraft}
          />
        </div>
        <p className="px-4 py-2 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
          {copy.disclaimer}
        </p>
      </div>
    </main>
  );
}

/** Maps the segmented control's `"auto" | "el" | "en"` value to the session type. */
function toLocaleSelection(value: string): LocaleSelection {
  return isSupportedLocale(value) ? value : undefined;
}
