/** Category label: a colour dot and text, readable on any ground. */
export function CategoryTag({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-sm text-[var(--color-foues-text-secondary)]">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      {children}
    </span>
  );
}
