import type { HeroLandingProps } from "@/types/blocks";
import { mediaUrl, mediaAlt, mediaPosition } from "@/lib/media";
import { ButtonLink, kindFromVariant } from "@/components/ui/Button";
import { HeroPanel } from "@/components/ui/HeroPanel";

const SCRIM =
  "linear-gradient(to right, color-mix(in srgb, var(--color-foues-ground) 88%, transparent), color-mix(in srgb, var(--color-foues-ground) 45%, transparent) 60%, color-mix(in srgb, var(--color-foues-ground) 15%, transparent))";

export default function HeroLanding({ title, subtitle, backgroundImage, buttons }: HeroLandingProps) {
  const url = mediaUrl(backgroundImage);

  return (
    <HeroPanel
      image={url ? { url, alt: mediaAlt(backgroundImage, title ?? ""), position: mediaPosition(backgroundImage) } : null}
      scrim={SCRIM}
      height="min-h-[26rem] md:min-h-[min(38rem,74vh)]"
    >
      {title && (
        <h1 className="text-balance text-[clamp(2.5rem,1.4rem+4.6vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
          {title}
        </h1>
      )}
      {subtitle && (
        <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-white/85 md:text-xl">{subtitle}</p>
      )}
      {buttons.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-3">
          {buttons.map((btn, i) => (
            <ButtonLink key={i} label={btn.label} url={btn.url} kind={kindFromVariant(btn.variant)} tone="inverse" />
          ))}
        </div>
      )}
    </HeroPanel>
  );
}
