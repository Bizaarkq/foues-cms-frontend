import Link from "next/link";
import type { IconStripProps } from "@/types/blocks";
import type { QuickLinkItem } from "@/types/elements";
import { BlockShell } from "@/components/ui/BlockShell";
import { LucideIcon } from "@/components/ui/LucideIcon";

const PILL =
  "inline-flex min-h-12 items-center gap-3 rounded-full border border-[var(--color-foues-hairline)] bg-[var(--color-foues-surface-raised)] px-5 font-medium text-[var(--color-foues-heading)]";
const PILL_LINK =
  "transition-colors hover:border-[var(--color-foues-accent)] hover:bg-[var(--color-foues-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-foues-accent)]";

export default function IconStrip({ title, links }: IconStripProps) {
  if (!links?.length) return null;
  return (
    <BlockShell title={title}>
      <ul className="flex flex-wrap gap-3">
        {links.map((item, i) => (
          <li key={i}>
            <IconPill item={item} />
          </li>
        ))}
      </ul>
    </BlockShell>
  );
}

function IconPill({ item }: { item: QuickLinkItem }) {
  const body = (
    <>
      <LucideIcon
        name={item.icon}
        size={20}
        strokeWidth={1.8}
        className="shrink-0 text-[var(--color-foues-red)]"
        aria-hidden="true"
      />
      {item.label}
    </>
  );
  return item.url ? (
    <Link href={item.url} className={`${PILL} ${PILL_LINK}`}>
      {body}
    </Link>
  ) : (
    <span className={PILL}>{body}</span>
  );
}
