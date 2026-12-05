"use client";

import { useLayoutEffect, type RefObject } from "react";

/** Cap for the auto-growing composer before it starts scrolling. */
export const MAX_TEXTAREA_HEIGHT_PX = 160;

/** Ratio of `MAX_MESSAGE_LENGTH` at which the counter switches to a warning. */
export const WARN_THRESHOLD = 0.9;

/** Resizes a `rows={1}` textarea to fit its content, up to the height cap. */
export function resizeTextareaToContent(
  textarea: HTMLTextAreaElement,
  maxHeightPx = MAX_TEXTAREA_HEIGHT_PX
): void {
  textarea.style.height = "auto";
  // scrollHeight excludes borders, but the height we set is border-box.
  const border = textarea.offsetHeight - textarea.clientHeight;
  const contentHeight = textarea.scrollHeight + border;
  textarea.style.height = `${Math.min(contentHeight, maxHeightPx)}px`;
  textarea.style.overflowY = contentHeight > maxHeightPx ? "auto" : "hidden";
}

/** Keeps a textarea sized to its value whenever that value changes. */
export function useAutoResizeTextarea(
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string
): void {
  useLayoutEffect(() => {
    const textarea = ref.current;
    if (textarea) {
      resizeTextareaToContent(textarea);
    }
  }, [ref, value]);
}
