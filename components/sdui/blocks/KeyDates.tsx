import { CalendarDays } from "lucide-react";
import type { KeyDatesProps } from "@/types/blocks";
import type { DateEntry } from "@/types/elements";
import { EmptyState } from "@/components/sdui/EmptyState";
import { KeyDatesCalendarClient } from "@/components/sdui/blocks/KeyDatesCalendarClient";
import {
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  currentDate,
  formatDateRange,
  parseISODate,
} from "./key-dates-utils";
import { BlockShell } from "@/components/ui/BlockShell";
import { CategoryTag } from "@/components/ui/CategoryTag";

/**
 * KeyDates ("Calendario") — fechas importantes en dos vistas:
 * - list (RSC, acá): lista cronológica con rango de fechas y categoría.
 * - calendar: mes ancla estilo Google Calendar, delegado al componente
 *   cliente KeyDatesCalendarClient (chips por día + modal de día).
 * Helpers compartidos en key-dates-utils.ts.
 */

// ---------------------------------------------------------------------------
// List sub-component
// ---------------------------------------------------------------------------

function DateList({ items }: { items: DateEntry[] }) {
  if (items.length === 0) {
    return <EmptyState icon={CalendarDays} message="Todavía no hay fechas configuradas." />;
  }

  const sorted = [...items].sort(
    (a, b) => parseISODate(a.start_date).getTime() - parseISODate(b.start_date).getTime()
  );

  return (
    <ul>
      {sorted.map((item, i) => (
        <li
          key={i}
          className="grid gap-x-8 gap-y-1 border-t border-[var(--color-foues-hairline)] py-5 @3xl:grid-cols-[13rem_1fr_auto] @3xl:items-baseline"
        >
          <p className="font-display font-semibold tabular-nums text-[var(--color-foues-accent)] @3xl:text-lg">
            {formatDateRange(item.start_date, item.end_date)}
          </p>
          <div>
            <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em] text-[var(--color-foues-heading)]">
              {item.label}
            </h3>
            {item.description && (
              <p className="mt-1 text-pretty text-[var(--color-foues-text-secondary)]">{item.description}</p>
            )}
          </div>
          {item.category && (
            <CategoryTag color={CATEGORY_COLOR[item.category]}>{CATEGORY_LABEL[item.category]}</CategoryTag>
          )}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function KeyDates({ title, display_mode, items }: KeyDatesProps) {
  const effectiveMode = display_mode ?? "list";

  return (
    <BlockShell title={title}>
      {effectiveMode === "calendar" ? (
        <KeyDatesCalendarClient items={items} renderedOn={currentDate()} />
      ) : (
        <DateList items={items} />
      )}
    </BlockShell>
  );
}
