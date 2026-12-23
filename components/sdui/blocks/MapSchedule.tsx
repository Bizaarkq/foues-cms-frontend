import type { MapScheduleProps } from "@/types/blocks";
import { BlockHeading, BlockShell } from "@/components/ui/BlockShell";
import { Hours } from "../elements/Hours";
import { MapFrame } from "../elements/MapFrame";

export default function MapSchedule({ clinic_name, address, embed_url, hours, schedule_text }: MapScheduleProps) {
  return (
    <BlockShell>
      <div className="grid gap-8 @3xl:grid-cols-2 @3xl:gap-12">
        <MapFrame
          src={embed_url}
          title={`Mapa de ${clinic_name}`}
          className="aspect-[4/3] @3xl:aspect-auto @3xl:min-h-96"
        />
        <div className="@3xl:py-4">
          <BlockHeading title={clinic_name} subtitle={address} />
          <Hours hours={hours} note={schedule_text} />
        </div>
      </div>
    </BlockShell>
  );
}
