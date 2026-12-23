import type { TimelineProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";

export default function Timeline({ title, items }: TimelineProps) {
  if (items.length === 0) return null;

  return (
    <BlockShell title={title}>
      {/* Narrow: a vertical list. Wide: equal columns that scroll sideways
          only when there are more events than fit. */}
      <ol
        className="grid @3xl:auto-cols-[minmax(13rem,1fr)] @3xl:grid-flow-col @3xl:overflow-x-auto @3xl:py-2"
        // Four events of 13rem can already be wider than the block.
        tabIndex={items.length > 3 ? 0 : undefined}
      >
        {items.map((item, i) => (
          <li
            key={i}
            className="relative border-l border-[var(--color-foues-hairline)] pb-9 pl-6 last:pb-0 @3xl:border-l-0 @3xl:border-t @3xl:pb-0 @3xl:pl-0 @3xl:pr-8 @3xl:pt-7"
          >
            <span
              className="absolute -left-[5.5px] top-3 h-2.5 w-2.5 rounded-full bg-[var(--color-foues-accent)] @3xl:-top-[5.5px] @3xl:left-0"
              aria-hidden="true"
            />
            <p className="font-display text-3xl font-semibold leading-none tracking-[-0.03em] text-[var(--color-foues-heading)] @3xl:text-4xl">
              {item.year}
            </p>
            {item.title && (
              <h3 className="mt-3 text-base font-semibold leading-snug text-[var(--color-foues-text-base)]">
                {item.title}
              </h3>
            )}
            {item.description && (
              <p className="mt-2 text-pretty text-[0.9375rem] leading-relaxed text-[var(--color-foues-text-secondary)]">
                {item.description}
              </p>
            )}
          </li>
        ))}
      </ol>
    </BlockShell>
  );
}
