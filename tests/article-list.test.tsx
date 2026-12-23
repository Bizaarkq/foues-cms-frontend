import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { ArticleGrid } from "@/components/sdui/blocks/ArticleList";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
beforeEach(() => {
  fetchMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const list = async (pageNumber: number) =>
  renderToStaticMarkup(
    (await ArticleGrid({
      title: null, category_filter: "all", page_size: 9, card_style: "default", columns: 3, pagePath: "/noticias", pageNumber,
    } as Parameters<typeof ArticleGrid>[0])) as ReactElement
  );
const answer = (total: number, pageCount: number) =>
  fetchMock.mockResolvedValue(
    Response.json({ data: { articles_connection: { nodes: [], pageInfo: { total, page: 1, pageSize: 9, pageCount } } } })
  );

it.each([1, 2])("says that page %i could not load when the CMS is down, instead of 404 or empty", async (page) => {
  fetchMock.mockResolvedValue(new Response("down", { status: 503 }));
  expect(await list(page)).toContain("No pudimos cargar los artículos");
});

it("still says that there are no articles when the CMS has none", async () => {
  answer(0, 0);
  expect(await list(1)).toContain("Todavía no hay artículos publicados");
});

it("still answers 404 for a page after the last one", async () => {
  answer(3, 1);
  await expect(list(2)).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
});
