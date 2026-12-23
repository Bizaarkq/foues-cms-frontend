import { beforeEach, describe, expect, it, vi } from "vitest";
import { routeAccess } from "@/lib/route-access";
import { getArticleBySlug, getIndexableRoutes, getMagazineIssueBySlug, getPageByPath } from "@/lib/strapi";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
beforeEach(() => {
  fetchMock.mockReset();
});

/**
 * null means "does not exist" and becomes a 404, which search engines use to
 * drop a page. An unreachable CMS must surface as an error (5xx) instead.
 */
describe.each([
  ["getPageByPath", () => getPageByPath("/posgrado")],
  ["getArticleBySlug", () => getArticleBySlug("nota")],
  ["getMagazineIssueBySlug", () => getMagazineIssueBySlug("ed-1")],
])("%s", (_name, load) => {
  it("throws when the CMS is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(load()).rejects.toThrow("fetch failed");
  });

  it("throws when the CMS answers with an error", async () => {
    fetchMock.mockResolvedValue(new Response("down", { status: 503 }));
    await expect(load()).rejects.toThrow("HTTP 503");
  });
});

it("still reports an unknown path as a missing route", async () => {
  fetchMock.mockResolvedValue(
    Response.json({ data: { routeByPath: [], navTree: [], mobileNavbar: null, footer: null } })
  );
  expect((await getPageByPath("/nada")).route).toBeNull();
});

it("keeps a page closed when its only role has no key", async () => {
  const route = { documentId: "r", path: "/x", label: "X", visibility: "public", allowed_roles: [{ key: null }], page: null };
  fetchMock.mockResolvedValue(
    Response.json({ data: { routeByPath: [route], navTree: [], mobileNavbar: null, footer: null } })
  );
  const loaded = (await getPageByPath("/x")).route!;
  expect(routeAccess(loaded, null)).toBe("login");
});

it("still reports an unknown article as null", async () => {
  fetchMock.mockResolvedValue(Response.json({ data: { articles: [] } }));
  expect(await getArticleBySlug("nada")).toBeNull();
});

it("reads the restrictions of every section above a page", async () => {
  const route = {
    documentId: "r", path: "/a/b/c/d", label: "D", visibility: "public", allowed_roles: [], page: null,
    parent: { active: true, visibility: "public", allowed_roles: [],
      parent: { active: true, visibility: "public", allowed_roles: [],
        parent: { active: true, visibility: "requires_login", allowed_roles: [{ key: "docente" }], parent: null } } },
  };
  fetchMock.mockImplementation(async () =>
    Response.json({ data: { routeByPath: [route], navTree: [], mobileNavbar: null, footer: null } })
  );
  const loaded = (await getPageByPath("/a/b/c/d")).route!;
  expect(routeAccess(loaded, null)).toBe("login");

  route.parent.parent.parent.active = false;
  expect((await getPageByPath("/a/b/c/d")).route).toBeNull();
});

it("keeps pages under a restricted section out of the sitemap", async () => {
  const page = { documentId: "p", updatedAt: null };
  const base = { type: "page", visibility: "public", updatedAt: null, allowed_roles: [], page };
  const parent = { active: true, visibility: "public", allowed_roles: [], parent: null };
  fetchMock.mockResolvedValue(
    Response.json({
      data: {
        routes: [
          { ...base, path: "/abierta", parent },
          { ...base, path: "/cerrada", parent: { ...parent, visibility: "requires_login" } },
          { ...base, path: "/apagada", parent: { ...parent, active: false } },
        ],
      },
    })
  );
  expect((await getIndexableRoutes()).map((r) => r.path)).toEqual(["/abierta"]);
});

it("closes a page nested deeper than the sections the query can read", async () => {
  // What the CMS returns at the last level: the section exists, unread.
  let parent: object = { documentId: "unread" };
  for (let i = 0; i < 6; i++) parent = { active: true, visibility: "public", allowed_roles: [], parent };
  const route = { documentId: "r", path: "/x", label: "X", visibility: "public", allowed_roles: [], page: null, parent };
  fetchMock.mockResolvedValue(
    Response.json({ data: { routeByPath: [route], navTree: [], mobileNavbar: null, footer: null } })
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(routeAccess((await getPageByPath("/x")).route!, null)).toBe("login");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).query).toContain("parent { documentId }");
});
