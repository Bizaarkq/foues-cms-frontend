import { beforeEach, describe, expect, it, vi } from "vitest";
import { routeAccess } from "@/lib/route-access";
import { getArticleBySlug, getMagazineIssueBySlug, getPageByPath } from "@/lib/strapi";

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
