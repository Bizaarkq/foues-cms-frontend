import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";
import { articleDate, formatDate } from "@/lib/format-date";

it("keeps the day of a date without a time", () => {
  expect(formatDate("2026-12-01", { month: "long", year: "numeric" })).toBe("diciembre de 2026");
});

it("shows a moment on its day in El Salvador", () => {
  // 8 p.m. on November 30 in El Salvador.
  expect(formatDate("2026-12-01T02:00:00.000Z")).toBe("30 de noviembre de 2026");
});

it("does not depend on the time zone of the server or the visitor", () => {
  const code = `import("./lib/format-date.ts").then(({ formatDate: f }) =>
    process.stdout.write(f("2026-12-01") + "|" + f("2026-12-01T02:00:00.000Z")))`;
  const run = (TZ: string) => execFileSync("node", ["-e", code], { env: { ...process.env, TZ }, encoding: "utf8" });
  for (const zone of ["UTC", "America/El_Salvador", "Asia/Tokyo"]) {
    expect(run(zone)).toBe("1 de diciembre de 2026|30 de noviembre de 2026");
  }
});

it.each([
  ["event", "2026-12-01", "1 de diciembre de 2026"],
  ["event", null, "15 de noviembre de 2026"],
  ["news", "2026-12-01", "15 de noviembre de 2026"],
] as const)("dates a %s with event date %s as %s", (category, event_date, expected) => {
  expect(articleDate({ category, event_date, publishedAt: "2026-11-15T18:00:00Z" })).toBe(expected);
});

it("has no date without a publication", () => {
  expect(articleDate({ category: "news", event_date: null, publishedAt: null })).toBeNull();
});
