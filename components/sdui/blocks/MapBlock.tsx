import type { MapProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { MapFrame } from "../elements/MapFrame";

export default function MapBlock({ title, address, embed_url }: MapProps) {
  if (!embed_url) return null;
  return (
    <BlockShell title={title} subtitle={address}>
      <MapFrame src={embed_url} title={title ?? "Mapa"} className="aspect-[4/3] @3xl:aspect-[21/9]" />
    </BlockShell>
  );
}
