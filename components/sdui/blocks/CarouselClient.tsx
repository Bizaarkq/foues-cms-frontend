"use client";

import Image from "next/image";
import { Carousel } from "@skeletonlabs/skeleton-react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { BlockShell } from "@/components/ui/BlockShell";

/** Slide with its image URL already resolved server-side (Carousel). */
export interface ResolvedSlide {
  url: string;
  alt: string;
  position?: string;
  width: number | null;
  height: number | null;
  title: string | null;
  text: string | null;
  link: string | null;
}

interface CarouselClientProps {
  title: string | null;
  slides: ResolvedSlide[];
  autoplay: boolean;
}

// Spanish (es-SV) aria labels for the Zag.js carousel machine.
const TRANSLATIONS = {
  nextTrigger: "Siguiente diapositiva",
  prevTrigger: "Diapositiva anterior",
  indicator: (index: number) => `Ir a la diapositiva ${index + 1}`,
  item: (index: number, count: number) => `Diapositiva ${index + 1} de ${count}`,
  autoplayStart: "Iniciar reproducción automática",
  autoplayStop: "Pausar reproducción automática",
};

const TRIGGER_CLASSES =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors " +
  "bg-[var(--color-foues-surface-raised)] border-[var(--color-foues-border-subtle)] " +
  "hover:bg-[var(--color-foues-surface-sunken)] disabled:opacity-40";

/**
 * Slide image with an optional caption: below the image in narrow containers,
 * where a long text would cover the photo, and over it in wide ones.
 */
function SlideFigure({ slide }: { slide: ResolvedSlide }) {
  const figure = (
    <figure className="relative @3xl:overflow-hidden @3xl:rounded-[var(--radius-foues-panel)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-foues-panel)] bg-[var(--color-foues-surface-sunken)] @3xl:aspect-[21/9]">
        <Image
          src={slide.url}
          alt={slide.alt}
          fill
          sizes="(min-width: 1024px) 1216px, 100vw"
          className="object-cover"
          style={{ objectPosition: slide.position }}
        />
      </div>
      {(slide.title || slide.text) && (
        <figcaption className="pt-4 text-[var(--color-foues-text-body)] @3xl:absolute @3xl:inset-x-0 @3xl:bottom-0 @3xl:bg-[linear-gradient(to_top,var(--color-foues-hero-overlay)_40%,transparent)] @3xl:px-10 @3xl:pb-9 @3xl:pt-28 @3xl:text-white">
          {slide.title && (
            <p className="max-w-4xl text-balance font-display text-xl font-semibold tracking-[-0.02em] text-[var(--color-foues-heading)] @3xl:text-3xl @3xl:text-white">
              {slide.title}
            </p>
          )}
          {slide.text && <p className="mt-1.5 max-w-2xl text-pretty">{slide.text}</p>}
        </figcaption>
      )}
    </figure>
  );

  if (!slide.link) return figure;
  return (
    <a href={slide.link} className="block" aria-label={slide.title ?? slide.alt}>
      {figure}
    </a>
  );
}

/**
 * CarouselClient — curated wrapper around Skeleton (Zag.js) Carousel.
 * One slide → static figure, no controls. Autoplay is the only behavior
 * flag exposed from the CMS; visitors can always pause it.
 */
export default function CarouselClient({ title, slides, autoplay }: CarouselClientProps) {
  return (
    <BlockShell title={title}>
      {slides.length === 1 ? (
        // Single slide: static render, no carousel machinery.
        <SlideFigure slide={slides[0]} />
      ) : (
        <Carousel
          slideCount={slides.length}
          autoplay={autoplay}
          loop
          spacing="16px"
          translations={TRANSLATIONS}
        >
          <Carousel.ItemGroup>
            {slides.map((slide, i) => (
              <Carousel.Item key={i} index={i}>
                <SlideFigure slide={slide} />
              </Carousel.Item>
            ))}
          </Carousel.ItemGroup>

          <Carousel.Context>
            {(carousel) => (
              <Carousel.Control className="mt-4 flex items-center justify-end gap-3">
                <Carousel.PrevTrigger className={TRIGGER_CLASSES}>
                  <ChevronLeft
                    className="h-5 w-5"
                    style={{ color: "var(--color-foues-heading)" }}
                    aria-hidden="true"
                  />
                </Carousel.PrevTrigger>

                <Carousel.IndicatorGroup className="flex min-w-0 flex-wrap items-center justify-center">
                  {slides.map((_, i) => (
                    <Carousel.Indicator
                      key={i}
                      index={i}
                      className="flex h-6 w-6 items-center justify-center rounded-full before:h-2.5 before:w-2.5 before:rounded-full before:bg-[var(--color-foues-border-subtle)] before:transition-colors data-[current]:before:bg-[var(--color-foues-accent)]"
                    />
                  ))}
                </Carousel.IndicatorGroup>

                <Carousel.NextTrigger className={TRIGGER_CLASSES}>
                  <ChevronRight
                    className="h-5 w-5"
                    style={{ color: "var(--color-foues-heading)" }}
                    aria-hidden="true"
                  />
                </Carousel.NextTrigger>

                {autoplay && (
                  <Carousel.AutoplayTrigger className={TRIGGER_CLASSES}>
                    {carousel.isPlaying ? (
                      <Pause
                        className="h-4 w-4"
                        style={{ color: "var(--color-foues-heading)" }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Play
                        className="h-4 w-4"
                        style={{ color: "var(--color-foues-heading)" }}
                        aria-hidden="true"
                      />
                    )}
                  </Carousel.AutoplayTrigger>
                )}
              </Carousel.Control>
            )}
          </Carousel.Context>
        </Carousel>
      )}
    </BlockShell>
  );
}
