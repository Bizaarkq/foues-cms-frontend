"use client";

import { Tabs } from "@skeletonlabs/skeleton-react";
import type { TabsBlockProps } from "@/types/blocks";
import MarkdownContent from "../MarkdownContent";
import { BlockShell } from "@/components/ui/BlockShell";

const PANEL_PROSE = "prose prose-lg max-w-[46rem]";

/**
 * TabsBlock — curated wrapper around Skeleton (Zag.js) Tabs.
 * First tab active by default; content is markdown rendered like RichText.
 * Empty state: no items → nothing; one item → plain section without tab bar.
 */
export default function TabsBlock({ title, items }: TabsBlockProps) {
  if (!items || items.length === 0) return null;

  return (
    <BlockShell title={title}>
      {items.length === 1 ? (
        // Single item: plain section, no tab bar.
        <div>
          <h3
            className="mb-4 text-lg font-semibold"
            style={{ color: "var(--color-foues-heading)" }}
          >
            {items[0].label}
          </h3>
          <MarkdownContent content={items[0].content} className={PANEL_PROSE} />
        </div>
      ) : (
        <Tabs defaultValue="tab-0">
          <Tabs.List
            aria-label={title ?? "Pestañas de contenido"}
            className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-[var(--color-foues-tint)] p-1.5"
          >
            {items.map((item, i) => (
              <Tabs.Trigger
                key={i}
                value={`tab-${i}`}
                className="min-h-11 whitespace-nowrap rounded-full px-5 text-[0.9375rem] font-medium text-[var(--color-foues-text-secondary)] transition-colors hover:text-[var(--color-foues-heading)] focus-visible:outline-2 focus-visible:outline-[var(--color-foues-accent)] aria-selected:bg-[var(--color-foues-ground)] aria-selected:text-white"
              >
                {item.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {items.map((item, i) => (
            <Tabs.Content key={i} value={`tab-${i}`} className="pt-8">
              <MarkdownContent content={item.content} className={PANEL_PROSE} />
            </Tabs.Content>
          ))}
        </Tabs>
      )}
    </BlockShell>
  );
}
