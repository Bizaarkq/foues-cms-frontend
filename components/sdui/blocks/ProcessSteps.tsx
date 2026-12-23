import type { ProcessStepsProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { LucideIcon } from "@/components/ui/LucideIcon";

export default function ProcessSteps({ title, steps }: ProcessStepsProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <BlockShell title={title}>
      {/* Each step draws its right and bottom line; the list clips the outer ones. */}
      <ol className="grid overflow-hidden rounded-[var(--radius-foues-card)] border border-[var(--color-foues-hairline)] bg-[var(--color-foues-surface-raised)] @3xl:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
        {steps.map((step, i) => (
          <li
            key={i}
            className="-mb-px -mr-px flex gap-5 border-b border-r border-[var(--color-foues-hairline)] p-6 @3xl:flex-col @3xl:gap-10 @3xl:p-7"
          >
            <div className="flex shrink-0 flex-col items-center gap-4 @3xl:flex-row @3xl:justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-foues-ground)] font-display text-base font-semibold text-white">
                <span className="sr-only">Paso </span>
                {step.number}
              </span>
              <LucideIcon
                name={step.icon}
                size={26}
                strokeWidth={1.6}
                className="text-[var(--color-foues-accent)]"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em] text-[var(--color-foues-heading)]">
                {step.title}
              </h3>
              {step.description && (
                <p className="mt-1.5 text-pretty text-[0.9375rem] leading-relaxed text-[var(--color-foues-text-secondary)]">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </BlockShell>
  );
}
