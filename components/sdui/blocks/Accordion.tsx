"use client";

import { Accordion } from "@skeletonlabs/skeleton-react";
import { Plus } from "lucide-react";
import type { AccordionBlockProps } from "@/types/blocks";
import MarkdownContent from "../MarkdownContent";
import { BlockShell } from "@/components/ui/BlockShell";

/**
 * AccordionBlock — curated wrapper around Skeleton (Zag.js) Accordion.
 * Panel content is markdown, rendered with the same pipeline as RichText.
 * Empty state: no items → renders nothing.
 */
export default function AccordionBlock({ title, items }: AccordionBlockProps) {
  if (!items || items.length === 0) return null;

  return (
    <BlockShell title={title}>
      <Accordion collapsible multiple className="w-full">
        {items.map((item, i) => (
          <Accordion.Item
            key={i}
            value={`item-${i}`}
            className="border-t"
            style={{ borderColor: "var(--color-foues-hairline)" }}
          >
            <Accordion.ItemTrigger className="group flex w-full items-center justify-between gap-6 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-foues-accent)]">
              <span
                className="text-lg font-semibold tracking-[-0.01em] @3xl:text-xl"
                style={{ color: "var(--color-foues-heading)" }}
              >
                {item.label}
              </span>
              <Accordion.ItemIndicator className="shrink-0 transition-transform duration-200 group-aria-expanded:rotate-45">
                <Plus
                  className="h-5 w-5"
                  style={{ color: "var(--color-foues-accent)" }}
                  aria-hidden="true"
                />
              </Accordion.ItemIndicator>
            </Accordion.ItemTrigger>
            <Accordion.ItemContent className="pb-5">
              <MarkdownContent
                content={item.content}
                className="prose prose-lg max-w-[46rem] pb-2"
              />
            </Accordion.ItemContent>
          </Accordion.Item>
        ))}
      </Accordion>
    </BlockShell>
  );
}
