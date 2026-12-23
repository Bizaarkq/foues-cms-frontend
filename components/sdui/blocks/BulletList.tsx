import { Check } from "lucide-react";
import type { BulletListProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { ButtonLink, kindFromVariant } from "@/components/ui/Button";

export default function BulletList({ title, items, cta }: BulletListProps) {
  return (
    <BlockShell title={title}>
      {items.length > 0 && (
        <ul className="grid gap-x-10 @3xl:grid-cols-2">
          {items.map((item, i) => (
            <li
              key={i}
              className="flex items-start gap-3 border-t border-[var(--color-foues-hairline)] py-4 text-lg leading-snug text-[var(--color-foues-text-body)]"
            >
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-foues-accent)]" aria-hidden="true" />
              {item.text}
            </li>
          ))}
        </ul>
      )}
      {cta && (
        <div className="mt-6">
          <ButtonLink label={cta.label} url={cta.url} kind={kindFromVariant(cta.variant)} />
        </div>
      )}
    </BlockShell>
  );
}
