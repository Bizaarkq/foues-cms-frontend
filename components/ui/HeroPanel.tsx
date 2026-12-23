import type { ReactNode } from "react";
import Image from "next/image";
import { DentalArch } from "./DentalArch";

interface HeroPanelProps {
  image: { url: string; alt: string } | null;
  /** CSS background laid over the photo so the white text stays readable. */
  scrim: string;
  /** Tailwind min-height of the panel. */
  height: string;
  children: ReactNode;
}

/** Rounded panel shared by both heroes: a photo, or the arch when there is none. */
export function HeroPanel({ image, scrim, height, children }: HeroPanelProps) {
  return (
    <section className="foues-hero">
      <div
        className={`relative isolate flex items-end overflow-hidden rounded-[var(--radius-foues-panel)] bg-[var(--color-foues-ground)] text-white ${height}`}
      >
        {image ? (
          <>
            <Image
              src={image.url}
              alt={image.alt}
              fill
              priority
              sizes="100vw"
              className="-z-20 object-cover object-center"
            />
            <div className="absolute inset-0 -z-10" style={{ background: scrim }} aria-hidden="true" />
          </>
        ) : (
          <DentalArch className="absolute right-0 top-1/2 -z-10 h-full max-h-[34rem] -translate-y-1/2 -rotate-90 text-[var(--color-foues-accent)] opacity-25 xl:opacity-80" />
        )}
        <div className="foues-shell py-10 md:py-14">
          <div className="foues-enter max-w-3xl">{children}</div>
        </div>
      </div>
    </section>
  );
}
