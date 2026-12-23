import type { GradientOption, HeroPageProps } from "@/types/blocks";
import { mediaUrl, mediaAlt, mediaPosition } from "@/lib/media";
import { HeroPanel } from "@/components/ui/HeroPanel";

const fade = (color: string, strength: number) =>
  `linear-gradient(to top, color-mix(in srgb, ${color} ${strength}%, transparent), color-mix(in srgb, ${color} ${strength * 0.6}%, transparent) 40%, transparent 85%)`;

// REQ-HP-02: no gradient in the CMS means the same as "none", nothing over the photo.
const SCRIM: Record<GradientOption, string | null> = {
  none: null,
  primary: fade("var(--color-foues-ground)", 92),
  secondary: fade("color-mix(in srgb, var(--color-foues-accent) 70%, #000)", 92),
};

export default function HeroPage({ title, subtitle, backgroundImage, gradient }: HeroPageProps) {
  const url = mediaUrl(backgroundImage);

  return (
    <HeroPanel
      image={url ? { url, alt: mediaAlt(backgroundImage, title ?? ""), position: mediaPosition(backgroundImage) } : null}
      scrim={SCRIM[gradient ?? "none"]}
      height={url ? "min-h-[22rem] md:min-h-[min(30rem,60vh)]" : "min-h-[15rem] md:min-h-[19rem]"}
    >
      {title && (
        <h1 className="text-balance text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.03em]">
          {title}
        </h1>
      )}
      {subtitle && (
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-white/85">{subtitle}</p>
      )}
    </HeroPanel>
  );
}
