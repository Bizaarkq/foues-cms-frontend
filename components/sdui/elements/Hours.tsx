import type { ScheduleEntryElement } from "@/types/elements";
import MarkdownContent from "../MarkdownContent";

/** Opening hours with an optional note, shared by both clinic blocks. */
export function Hours({ hours, note }: { hours: ScheduleEntryElement[]; note: string | null }) {
  return (
    <>
      {hours.length > 0 && (
        <dl className="border-t border-[var(--color-foues-hairline)]">
          {hours.map((entry, i) => (
            <div
              key={i}
              className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-[var(--color-foues-hairline)] py-3.5 text-lg"
            >
              <dt className="font-medium text-[var(--color-foues-heading)]">{entry.day_range}</dt>
              <dd className="tabular-nums text-[var(--color-foues-text-body)]">{entry.time_range}</dd>
            </div>
          ))}
        </dl>
      )}
      {note && <MarkdownContent content={note} className="prose mt-5 max-w-none" />}
    </>
  );
}
