import { ButtonLink, kindFromVariant } from "@/components/ui/Button";
import { DentalArch } from "@/components/ui/DentalArch";
import type { CtaProps } from "@/types/blocks";

export default function Cta({ title, description, buttons }: CtaProps) {
  return (
    <section className="foues-block">
      <div className="foues-shell">
        <div className="@container relative isolate overflow-hidden rounded-[var(--radius-foues-panel)] bg-[var(--color-foues-ground)] px-6 py-10 text-white md:px-12 md:py-14">
          <DentalArch className="absolute right-[4%] top-[14%] -z-10 hidden h-[24rem] text-[var(--color-foues-accent)] opacity-70 @4xl:block" />
          <div className="flex max-w-2xl flex-col gap-8">
            {(title || description) && (
              <div>
                {title && (
                  <h2 className="text-balance text-[length:var(--block-heading)] font-semibold leading-[1.1] tracking-[-0.025em]">
                    {title}
                  </h2>
                )}
                {description && (
                  <p className="mt-3 text-pretty text-lg leading-relaxed text-white/85">{description}</p>
                )}
              </div>
            )}
            {buttons.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {buttons.map((btn, i) => (
                  <ButtonLink key={i} label={btn.label} url={btn.url} kind={kindFromVariant(btn.variant)} tone="inverse" />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
