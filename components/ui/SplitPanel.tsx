import type { ReactNode } from "react";

/** Tinted panel with its title on the left and its content on the right; stacked when narrow. */
export function SplitPanel({ title, children }: { title: string | null; children: ReactNode }) {
  return (
    <section className="foues-block">
      <div className="foues-shell">
        <div className="@container rounded-[var(--radius-foues-panel)] bg-[var(--color-foues-tint)] p-6 md:p-10">
          <div className={title ? "grid gap-6 @3xl:grid-cols-[5fr_7fr] @3xl:gap-12" : ""}>
            {title && (
              <h2 className="text-balance text-[length:var(--block-heading)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--color-foues-heading)]">
                {title}
              </h2>
            )}
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
