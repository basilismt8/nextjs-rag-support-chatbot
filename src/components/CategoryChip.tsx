"use client";

import type { ReactNode } from "react";

interface CategoryChipProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}

export default function CategoryChip({
  active,
  onClick,
  children,
}: CategoryChipProps) {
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
