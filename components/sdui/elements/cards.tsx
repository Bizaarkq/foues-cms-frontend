/**
 * Shared card renderers for ArticleList (and any future grid block).
 *
 * Each variant consumes a CardElement: image, title, description, url, tag.
 * Styles: default | compact | featured | horizontal (CARD_COMPONENTS map).
 */

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CardStyle } from "@/types/blocks";
import type { CardElement } from "@/types/elements";
import { mediaUrl, mediaAlt, mediaPosition } from "@/lib/media";

const CARD_FOCUS =
  "rounded-[var(--radius-foues-card)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-foues-accent)]";
const PHOTO_ZOOM = "object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]";
const TITLE =
  "text-pretty font-semibold leading-snug tracking-[-0.01em] text-[var(--color-foues-heading)] decoration-[var(--color-foues-red)] decoration-2 underline-offset-4 group-[a]:group-hover:underline";

interface CardProps {
  item: CardElement;
  /** Columns of the list on wide screens, to ask for a photo of that width. */
  columns?: number;
}

const photoSizes = (columns = 3) =>
  `(min-width:1280px) ${Math.round(1216 / columns)}px, (min-width:740px) ${Math.round(100 / columns)}vw, 100vw`;

function CardFrame({ url, className = "", children }: { url: string | null; className?: string; children: ReactNode }) {
  return url ? (
    <Link href={url} className={`group block h-full ${CARD_FOCUS} ${className}`}>
      {children}
    </Link>
  ) : (
    <div className={`group h-full rounded-[var(--radius-foues-card)] ${className}`}>{children}</div>
  );
}

function CardPhoto({ item, className, sizes }: { item: CardElement; className: string; sizes: string }) {
  const url = mediaUrl(item.image);
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-[var(--radius-foues-card)] bg-[var(--color-foues-tint)] ${className}`}>
      {url && <Image src={url} alt={mediaAlt(item.image, item.title)} fill className={PHOTO_ZOOM} style={{ objectPosition: mediaPosition(item.image) }} sizes={sizes} />}
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return children ? <p className="text-sm text-[var(--color-foues-text-muted)]">{children}</p> : null;
}

export function CardDefault({ item, columns }: CardProps) {
  return (
    <CardFrame url={item.url}>
      <CardPhoto item={item} className="aspect-[3/2] w-full" sizes={photoSizes(columns)} />
      <div className="mt-4 flex flex-col gap-1.5">
        <Tag>{item.tag}</Tag>
        <h3 className={`text-xl ${TITLE}`}>{item.title}</h3>
        {item.description && (
          <p className="line-clamp-3 text-pretty leading-relaxed text-[var(--color-foues-text-secondary)]">
            {item.description}
          </p>
        )}
      </div>
    </CardFrame>
  );
}

export function CardCompact({ item }: CardProps) {
  return (
    <CardFrame url={item.url}>
      <div className="flex h-full flex-col gap-1 border-t border-[var(--color-foues-hairline)] pt-4">
        <Tag>{item.tag}</Tag>
        <h3 className={`text-lg ${TITLE}`}>{item.title}</h3>
        {item.description && (
          <p className="line-clamp-2 text-[var(--color-foues-text-secondary)]">{item.description}</p>
        )}
      </div>
    </CardFrame>
  );
}

export function CardFeatured({ item, columns }: CardProps) {
  const url = mediaUrl(item.image);
  return (
    <CardFrame url={item.url}>
      <div className="relative isolate flex h-full min-h-80 items-end overflow-hidden rounded-[var(--radius-foues-card)] bg-[var(--color-foues-ground)] text-white">
        {url && (
          <>
            <Image
              src={url}
              alt={mediaAlt(item.image, item.title)}
              fill
              className={`-z-20 ${PHOTO_ZOOM}`}
              style={{ objectPosition: mediaPosition(item.image) }}
              sizes={photoSizes(columns)}
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent" aria-hidden="true" />
          </>
        )}
        <div className="p-6">
          {item.tag && <p className="text-sm text-white/80">{item.tag}</p>}
          <h3 className="mt-1 text-pretty text-2xl font-semibold leading-tight tracking-[-0.02em]">{item.title}</h3>
          {item.description && <p className="mt-2 line-clamp-2 text-white/85">{item.description}</p>}
        </div>
      </div>
    </CardFrame>
  );
}

export function CardHorizontal({ item }: CardProps) {
  return (
    <CardFrame url={item.url}>
      <div className="flex h-full items-start gap-4">
        {item.image && <CardPhoto item={item} className="aspect-square w-28" sizes="112px" />}
        <div className="flex min-w-0 flex-col gap-1">
          <Tag>{item.tag}</Tag>
          <h3 className={`text-lg ${TITLE}`}>{item.title}</h3>
          {item.description && (
            <p className="line-clamp-2 text-[0.9375rem] text-[var(--color-foues-text-secondary)]">{item.description}</p>
          )}
        </div>
      </div>
    </CardFrame>
  );
}

/** card_style → variant component (O(1) lookup, unknown falls back to default). */
export const CARD_COMPONENTS: Record<CardStyle, (props: CardProps) => React.JSX.Element> = {
  default: CardDefault,
  compact: CardCompact,
  featured: CardFeatured,
  horizontal: CardHorizontal,
};
