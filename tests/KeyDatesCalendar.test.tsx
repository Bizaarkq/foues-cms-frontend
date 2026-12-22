// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { KeyDatesCalendarClient } from "@/components/sdui/blocks/KeyDatesCalendarClient";
import type { DateEntry } from "@/types/elements";

afterEach(() => vi.useRealTimers());

const items = [
  { start_date: "2026-01-10", end_date: "2026-12-30", label: "Ciclo", description: null, category: null },
] as unknown as DateEntry[];

const today = (root: HTMLElement) =>
  [...root.querySelectorAll(".sr-only")].find((el) => el.textContent === " (hoy)")?.parentElement
    ?.textContent;

it("marks the visitor's day on a page cached earlier", () => {
  // A mismatch makes React discard the HTML and rebuild the whole page.
  const onRecoverableError = vi.fn();
  vi.useFakeTimers({ toFake: ["Date"] });

  vi.setSystemTime(new Date(2026, 4, 20, 12));
  const container = document.createElement("div");
  container.innerHTML = renderToString(
    <KeyDatesCalendarClient items={items} renderedOn="2026-05-20" />
  );
  expect(today(container)).toBe("20 (hoy)");

  vi.setSystemTime(new Date(2026, 5, 3, 9));
  document.body.append(container);
  render(<KeyDatesCalendarClient items={items} renderedOn="2026-05-20" />, {
    container,
    hydrate: true,
    onRecoverableError,
  });

  expect(today(container)).toBe("3 (hoy)");
  expect(container.textContent).toContain("junio");
  expect(onRecoverableError).not.toHaveBeenCalled();
});
