import { env } from "./env";
import type { StrapiMedia } from "@/types/strapi";

export function mediaUrl(media: StrapiMedia | null): string | null {
  if (!media) return null;
  const u = media.url;
  if (/^https?:\/\//i.test(u)) return u;
  return `${env.strapi.publicUrl}${u.startsWith("/") ? "" : "/"}${u}`;
}

export function mediaAlt(media: StrapiMedia | null, fallback: string = ""): string {
  if (!media) return fallback;
  return media.alternativeText ?? media.name ?? fallback ?? "";
}

const isPercent = (value: unknown) => typeof value === "number" && value >= 0 && value <= 100;

/**
 * CSS `object-position` that keeps the focal point of a photo in view however
 * it is cropped. Editors set it in the media library. Without one, the block
 * decides the crop.
 */
export function mediaPosition(media: StrapiMedia | null): string | undefined {
  const { x, y } = media?.focalPoint ?? {};
  return isPercent(x) && isPercent(y) ? `${x}% ${y}%` : undefined;
}
