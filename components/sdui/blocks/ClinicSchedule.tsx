import type { ClinicScheduleProps } from "@/types/blocks";
import { SplitPanel } from "@/components/ui/SplitPanel";
import { Hours } from "../elements/Hours";

export default function ClinicSchedule({ clinic_name, hours, schedule_text }: ClinicScheduleProps) {
  return (
    <SplitPanel title={clinic_name}>
      <Hours hours={hours} note={schedule_text} />
    </SplitPanel>
  );
}
