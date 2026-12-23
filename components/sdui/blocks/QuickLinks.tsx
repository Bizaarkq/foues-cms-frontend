import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { QuickLinksProps } from "@/types/blocks";
import type { QuickLinkItem } from "@/types/elements";
import { BlockShell } from "@/components/ui/BlockShell";
import { LucideIcon } from "@/components/ui/LucideIcon";

// Literal class strings required by Tailwind v4 JIT.
// 0 = automatic; 1–12 = columns on a wide block, fewer when it is narrow.
const GRID_CLASS: Record<number, string> = {
  0: "@md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4",
  1: "",
  2: "@md:grid-cols-2",
  3: "@md:grid-cols-2 @3xl:grid-cols-3",
  4: "@md:grid-cols-2 @4xl:grid-cols-4",
  5: "@md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-5",
  6: "@md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-6",
  7: "@md:grid-cols-2 @3xl:grid-cols-4 @5xl:grid-cols-7",
  8: "@md:grid-cols-2 @3xl:grid-cols-4 @5xl:grid-cols-8",
  9: "@md:grid-cols-3 @3xl:grid-cols-5 @5xl:grid-cols-9",
  10: "@md:grid-cols-3 @3xl:grid-cols-5 @5xl:grid-cols-10",
  11: "@md:grid-cols-3 @3xl:grid-cols-6 @5xl:grid-cols-11",
  12: "@md:grid-cols-3 @3xl:grid-cols-6 @5xl:grid-cols-12",
};

const CARD =
  "group flex h-full min-h-24 items-center gap-4 rounded-[var(--radius-foues-card)] bg-[var(--color-foues-tint)] p-5 " +
  "@md:min-h-48 @md:flex-col @md:items-stretch @md:gap-10 @md:p-6";
const CARD_LINK =
  "transition-colors duration-200 hover:bg-[var(--color-foues-ground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-foues-accent)]";

export default function QuickLinks({ title, ql_columns, links }: QuickLinksProps) {
  if (links.length === 0) return null;

  return (
    <BlockShell title={title}>
      <ul className={`grid grid-cols-1 gap-3 @md:gap-4 ${GRID_CLASS[ql_columns ?? 0] ?? GRID_CLASS[0]}`}>
        {links.map((link, i) => (
          <li key={i}>
            <QuickLinkCard link={link} />
          </li>
        ))}
      </ul>
    </BlockShell>
  );
}

function QuickLinkCard({ link }: { link: QuickLinkItem }) {
  const body = (
    <>
      <span className="flex shrink-0 items-start justify-between">
        <LucideIcon
          name={link.icon}
          size={30}
          strokeWidth={1.6}
          className="text-[var(--color-foues-red)] transition-colors group-[a]:group-hover:text-white"
          aria-hidden="true"
        />
        {link.url && (
          <ArrowUpRight
            className="hidden h-5 w-5 text-[var(--color-foues-text-muted)] transition duration-200 group-hover:text-white motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5 @md:block"
            aria-hidden="true"
          />
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-balance font-display text-lg font-semibold leading-snug tracking-[-0.01em] text-[var(--color-foues-heading)] transition-colors group-[a]:group-hover:text-white @md:text-xl">
          {link.label}
        </span>
        {link.description && (
          <span className="mt-1.5 block text-pretty text-sm leading-relaxed text-[var(--color-foues-text-secondary)] transition-colors group-[a]:group-hover:text-white/80">
            {link.description}
          </span>
        )}
      </span>
    </>
  );

  return link.url ? (
    <Link href={link.url} className={`${CARD} ${CARD_LINK}`}>
      {body}
    </Link>
  ) : (
    <div className={CARD}>{body}</div>
  );
}
