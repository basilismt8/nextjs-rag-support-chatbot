"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { countCodePoints, validateOutgoingMessage } from "@/lib/chat-utils";
import { MAX_MESSAGE_LENGTH } from "@/types/chat-ui";

const MAX_TEXTAREA_HEIGHT_PX = 160;
const WARN_THRESHOLD = 0.9;

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop?: () => void;
  isLoading: boolean;
  placeholder: string;
  sendLabel: string;
  stopLabel: string;
  characterCountLabel: (count: number, max: number) => string;
  limitReachedLabel: (max: number) => string;
  disabled?: boolean;
  /** Prefills the composer, e.g. when a suggested prompt chip is clicked. */
  draft?: string;
  onDraftChange?: (value: string) => void;
}

export default function ChatInput({
  onSend,
  onStop,
  isLoading,
  placeholder,
  sendLabel,
  stopLabel,
  characterCountLabel,
  limitReachedLabel,
  disabled = false,
  draft,
  onDraftChange,
}: ChatInputProps) {
  const [internalValue, setInternalValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const value = draft !== undefined ? draft : internalValue;
  const setValue = (next: string) => {
    if (draft !== undefined) {
      onDraftChange?.(next);
    } else {
      setInternalValue(next);
    }
  };

  const length = countCodePoints(value);
  const validation = validateOutgoingMessage(value);
  const isOverLimit = length > MAX_MESSAGE_LENGTH;
  const isNearLimit = length >= MAX_MESSAGE_LENGTH * WARN_THRESHOLD;
  const canSend = validation.ok && !isLoading && !disabled;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    // scrollHeight excludes borders, but the height we set is border-box.
    const border = el.offsetHeight - el.clientHeight;
    const contentHeight = el.scrollHeight + border;
    el.style.height = `${Math.min(contentHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
    el.style.overflowY =
      contentHeight > MAX_TEXTAREA_HEIGHT_PX ? "auto" : "hidden";
  }, [value]);

  const submit = () => {
    if (!canSend) return;
    onSend(validation.value);
    setValue("");
    textareaRef.current?.focus();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setValue(event.target.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-zinc-200 bg-white/95 px-3 py-3 backdrop-blur sm:px-4 dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <div className="flex items-end gap-2">
        <label htmlFor="chat-input" className="sr-only">
          {placeholder}
        </label>
        <textarea
          id="chat-input"
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={disabled}
          aria-invalid={isOverLimit}
          aria-describedby="chat-input-counter"
          className="min-h-[44px] w-full resize-none overflow-hidden rounded-2xl border border-zinc-300 bg-white px-4 py-2.5 text-sm leading-6 text-zinc-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        {isLoading && onStop ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={stopLabel}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-zinc-300 text-zinc-600 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <span aria-hidden="true" className="block h-3 w-3 rounded-sm bg-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label={sendLabel}
            title={sendLabel}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M22 2 11 13" />
              <path d="M22 2 15 22l-4-9-9-4Z" />
            </svg>
          </button>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between px-1 text-[11px]">
        <span
          id="chat-input-counter"
          aria-live="polite"
          className={
            isOverLimit
              ? "font-medium text-red-600 dark:text-red-400"
              : isNearLimit
                ? "font-medium text-amber-600 dark:text-amber-400"
                : "text-zinc-400 dark:text-zinc-500"
          }
        >
          {isOverLimit
            ? limitReachedLabel(MAX_MESSAGE_LENGTH)
            : characterCountLabel(length, MAX_MESSAGE_LENGTH)}
        </span>
        <span className="hidden text-zinc-400 sm:inline dark:text-zinc-500">
          Enter ↵ · Shift+Enter ⏎
        </span>
      </div>
    </form>
  );
}