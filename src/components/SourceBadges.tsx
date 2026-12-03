import type { SourceCitation, SupportCategory } from "@/types/chat";
import { formatSimilarity } from "@/lib/chat-utils";

interface SourceBadgesProps {
  sources: SourceCitation[];
  title: string;
  similarityLabel: string;
  categoryNames: Record<SupportCategory, string>;
}

function isSupportCategory(value: string): value is SupportCategory {
  return Object.prototype.hasOwnProperty.call(
    { returns: true, shipping: true, payments: true, warranty: true },
    value
  );
}

function categoryLabel(
  category: string,
  names: Record<SupportCategory, string>
): string {
  return isSupportCategory(category) ? names[category] : category;
}

export default function SourceBadges({
  sources,
  title,
  similarityLabel,
  categoryNames,
}: SourceBadgesProps) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className="mt-3 rounded-xl border border-zinc-200 bg-white/70 p-3 dark:border-zinc-700 dark:bg-zinc-900/60"
    >
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </h4>
      <ul className="flex flex-col gap-2">
        {sources.map((source) => (
          <li
            key={`${source.id}-${source.slug}`}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"
          >
            <span
              className="inline-flex shrink-0 items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
              title={categoryLabel(source.category, categoryNames)}
            >
              {categoryLabel(source.category, categoryNames)}
            </span>
            <span className="min-w-0 flex-1 basis-40 break-words font-medium text-zinc-800 dark:text-zinc-100">
              {source.title}
            </span>
            <span
              className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              title={similarityLabel}
              aria-label={`${formatSimilarity(source.similarity)} ${similarityLabel}`}
            >
              {formatSimilarity(source.similarity)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}