import { beforeEach, expect, it, vi } from "vitest";

const isPreviewing = vi.hoisted(() => vi.fn());
const getPageByPath = vi.hoisted(() => vi.fn());
vi.mock("@/lib/draft-session", () => ({ isPreviewing }));
vi.mock("@/lib/strapi", () => ({ getPageByPath }));
vi.mock("@/components/live/renderBlocks", () => ({ renderBlocks: (blocks: unknown) => blocks }));

import { renderLiveBlocks } from "@/app/actions/render-live";

const content = [{ component: "blocks.cta", saved: null, fields: { title: "Hi" } }];

beforeEach(() => {
  isPreviewing.mockReset().mockImplementation(async (path: string) => path === "/allowed");
  getPageByPath.mockReset().mockResolvedValue({ route: { page: { content: [] } } });
});

it("renders only the page the preview pass was issued for", async () => {
  expect(await renderLiveBlocks("/other", content)).toBeNull();
  expect(await renderLiveBlocks(undefined as unknown as string, content)).toBeNull();
  expect(getPageByPath).not.toHaveBeenCalled();

  expect(await renderLiveBlocks("/allowed", content)).toMatchObject([{ title: "Hi" }]);
  expect(getPageByPath).toHaveBeenCalledWith("/allowed", { draft: true });
});

it("rejects content that is not a list of blocks", async () => {
  // Not null: that means "expired" and makes the editor reload.
  await expect(renderLiveBlocks("/allowed", { title: "x" })).rejects.toThrow("Invalid live content");
});
