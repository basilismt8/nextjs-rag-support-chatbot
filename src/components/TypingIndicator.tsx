interface TypingIndicatorProps {
  label: string;
  assistantLabel: string;
}

export default function TypingIndicator({
  label,
  assistantLabel,
}: TypingIndicatorProps) {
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
