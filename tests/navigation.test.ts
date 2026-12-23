import { describe, expect, it } from "vitest";
import { menuItems, navHref } from "@/lib/navigation";
import type { Viewer } from "@/lib/viewer";
import type { RouteNavItem } from "@/types/page";

const item = (path: string, over: Partial<RouteNavItem> = {}): RouteNavItem => ({
  documentId: path,
  path,
  label: path,
  slug: null,
  type: "page",
  order: 0,
  active: true,
  visibility: "public",
  allowedRoles: [],
  hasPage: true,
  children: [],
  ...over,
});

const menu = (children: RouteNavItem[], viewer: Viewer = null) =>
  menuItems([item("/", { children })], viewer);

describe("menuItems", () => {
  it("leaves out entries that have no published page", () => {
    expect(menu([item("/a"), item("/b", { hasPage: false })]).map((i) => i.path)).toEqual(["/a"]);
  });

  it("keeps a section without a page as a plain label while something under it exists", () => {
    const [section] = menu([
      item("/s", { type: "section", hasPage: false, children: [item("/s/a"), item("/s/b", { hasPage: false })] }),
    ]);
    expect(navHref(section)).toBeNull();
    expect(section.children.map((i) => i.path)).toEqual(["/s/a"]);
  });

  it("drops a section when everything under it is empty or hidden", () => {
    const children = [
      item("/s/a", { hasPage: false }),
      item("/s/b", { visibility: "requires-login" }),
    ];
    expect(menu([item("/s", { type: "section", hasPage: false, children })])).toEqual([]);
  });

  it("still hides gated entries, with everything under them", () => {
    const gated = item("/g", { allowedRoles: ["docente"], children: [item("/g/a")] });
    expect(menu([gated])).toEqual([]);
    const teacher = { user: { role: { key: "docente", name: "Docente" } } } as unknown as Viewer;
    expect(menu([gated], teacher)).toHaveLength(1);
  });

  it("sorts by order", () => {
    expect(menu([item("/b", { order: 2 }), item("/a", { order: 1 })]).map((i) => i.path)).toEqual(["/a", "/b"]);
  });
});

it("never links a header, even with a page", () => {
  expect(navHref(item("/h", { type: "header" }))).toBeNull();
  expect(navHref(item("/p"))).toBe("/p");
});
