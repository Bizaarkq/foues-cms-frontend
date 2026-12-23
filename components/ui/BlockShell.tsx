import type { ReactNode } from "react";

interface BlockHeadingProps {
  title?: string | null;
  subtitle?: string | null;
}

/** Title of a block. Every block uses it, so all of them read as one page. */
export function BlockHeading({ title, subtitle }: BlockHeadingProps) {
  if (!title && !subtitle) return null;
  return (
    <div className="mb-8 max-w-3xl">
      {title && (
        <h2 className="text-balance text-[length:var(--block-heading)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--color-foues-heading)]">
          {title}
        </h2>
      )}
      {subtitle && (
        <p className="mt-3 text-pretty text-lg leading-relaxed text-[var(--color-foues-text-secondary)]">
          {subtitle}
        </p>
      )}
    </div>
  );
}

interface BlockShellProps extends BlockHeadingProps {
  /** "tinted" puts the block on a soft accent ground, edge to edge. */
  tone?: "plain" | "tinted";
  children: ReactNode;
}

/**
 * Shared frame of a block: edges, vertical spacing and title.
 * The content is a size container: use `@…` variants instead of `md:`/`lg:`
 * for its columns, because a block may be alone on the page or in a narrow
 * column of a section.
 */
export function BlockShell({ title, subtitle, tone = "plain", children }: BlockShellProps) {
  return (
    <section className={`foues-block ${tone === "tinted" ? "foues-block--tinted" : ""}`}>
      <div className="foues-shell">
        <div className="@container">
          <BlockHeading title={title} subtitle={subtitle} />
          {children}
        </div>
      </div>
    </section>
  );
}
