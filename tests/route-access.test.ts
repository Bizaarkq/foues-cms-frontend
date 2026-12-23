import { describe, expect, it } from "vitest";
import { routeAccess } from "@/lib/route-access";
import type { Viewer } from "@/lib/viewer";

const viewer = (key: string | null) =>
  ({ user: { role: key ? { key, name: key } : null } }) as unknown as Viewer;

const open = { visibility: "public", allowedRoles: [] } as const;
const members = { visibility: "requires-login", allowedRoles: [] } as const;
const staff = { visibility: "public", allowedRoles: ["docente"] } as const;

describe("routeAccess", () => {
  it.each([
    ["public route, anonymous", open, null, "allow"],
    ["public route, logged in", open, viewer(null), "allow"],
    ["members route, anonymous", members, null, "login"],
    ["members route, logged in", members, viewer(null), "allow"],
    ["role route, anonymous", staff, null, "login"],
    ["role route, no role", staff, viewer(null), "not-found"],
    ["role route, another role", staff, viewer("estudiante"), "not-found"],
    ["role route, allowed role", staff, viewer("docente"), "allow"],
  ] as const)("%s → %s", (_name, route, who, expected) => {
    expect(routeAccess(route, who)).toBe(expected);
  });
});

describe("routeAccess under a restricted section", () => {
  const under = (...ancestors: Parameters<typeof routeAccess>[0][]) => ({ ...open, ancestors });

  it.each([
    ["members section, anonymous", under(members), null, "login"],
    ["members section, logged in", under(members), viewer(null), "allow"],
    ["role section, anonymous", under(staff), null, "login"],
    ["role section, another role", under(staff), viewer("estudiante"), "not-found"],
    ["role section, allowed role", under(staff), viewer("docente"), "allow"],
    ["restriction two levels up", under(open, staff), viewer("estudiante"), "not-found"],
    ["own and inherited roles must both match", { ...staff, ancestors: [{ ...staff, allowedRoles: ["decano"] }] }, viewer("docente"), "not-found"],
  ] as const)("%s → %s", (_name, route, who, expected) => {
    expect(routeAccess(route, who)).toBe(expected);
  });
});
