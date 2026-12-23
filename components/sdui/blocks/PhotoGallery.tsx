import Image from "next/image";
import type { PhotoGalleryProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { mediaUrl, mediaAlt } from "@/lib/media";

/** Width of a photo for each number of columns, so the browser asks for the right file. */
const SIZES: Record<string, string> = {
  col_2: "(min-width:1280px) 600px, (min-width:500px) 50vw, 100vw",
  col_3: "(min-width:1280px) 395px, (min-width:975px) 33vw, 50vw",
  col_4: "(min-width:1280px) 292px, (min-width:1120px) 25vw, (min-width:835px) 33vw, 50vw",
};

const COLS_MAP: Record<string, string> = {
  col_2: "columns-1 @md:columns-2",
  col_3: "columns-2 @4xl:columns-3",
  col_4: "columns-2 @3xl:columns-3 @5xl:columns-4",
};

export default function PhotoGallery({ title, subtitle, images, photo_columns }: PhotoGalleryProps) {
  if (images.length === 0) return null;

  return (
    <BlockShell title={title} subtitle={subtitle}>
      <div className={`${COLS_MAP[photo_columns] ?? COLS_MAP.col_3} gap-3 @3xl:gap-4`}>
        {images.map((img, i) => {
          const url = mediaUrl(img);
          if (!url) return null;
          return (
            <div
              key={img.documentId ?? i}
              className="mb-3 break-inside-avoid overflow-hidden rounded-[var(--radius-foues-card)] bg-[var(--color-foues-surface-sunken)] @3xl:mb-4"
            >
              <Image
                src={url}
                alt={mediaAlt(img, "")}
                width={img.width ?? 600}
                height={img.height ?? 400}
                sizes={SIZES[photo_columns] ?? SIZES.col_3}
                className="w-full object-cover"
              />
            </div>
          );
        })}
      </div>
    </BlockShell>
  );
}
