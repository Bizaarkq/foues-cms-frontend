import { beforeEach, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { stripMarkdown } from "@/lib/seo";
import { getPageByPath } from "@/lib/strapi";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
beforeEach(() => {
  fetchMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it.each([
  ["**negrita con *cursiva* dentro**", "negrita con cursiva dentro"],
  ["***todo** y parte*", "todo y parte"],
  ["_cursiva con **negrita**_", "cursiva con negrita"],
  ["2 * 3 * 4", "2 * 3 * 4"],
])("strips the emphasis of %s", (markdown, text) => {
  expect(stripMarkdown(markdown)).toBe(text);
});

it("ignores SEO texts that the CMS sends empty", async () => {
  const seo = { meta_title: "", meta_description: "  ", no_index: false, og_image: null };
  const page = { documentId: "p", title: "P", layout: "default", seo, content: [] };
  const route = { documentId: "r", path: "/p", label: "P", visibility: "public", allowed_roles: [], parent: null, page };
  fetchMock.mockResolvedValue(
    Response.json({ data: { routeByPath: [route], navTree: [], mobileNavbar: null, footer: null } })
  );
  expect((await getPageByPath("/p")).route!.page!.seo).toMatchObject({ metaTitle: null, metaDescription: null });
});

const home = (visibility: string) => ({
  path: "/", type: "page", visibility, allowed_roles: [], parent: null, updatedAt: null, page: { documentId: "p", updatedAt: null },
});
const listed = async (visibility: string) => {
  fetchMock.mockImplementation(async () => Response.json({ data: { routes: [home(visibility)], articles: [] } }));
  return (await sitemap()).map((entry) => entry.url);
};

it("lists the home page only when visitors can open it", async () => {
  expect(await listed("public")).toEqual(["http://site.test"]);
  expect(await listed("requires_login")).toEqual([]);
});

it("fails instead of serving an empty sitemap when the CMS is down", async () => {
  fetchMock.mockResolvedValue(new Response("down", { status: 503 }));
  await expect(sitemap()).rejects.toThrow("HTTP 503");
});
