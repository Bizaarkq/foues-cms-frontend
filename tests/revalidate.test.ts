import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const revalidateTag = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidateTag }));

import { POST } from "@/app/api/revalidate/route";

beforeEach(() => void revalidateTag.mockReset());

const notify = async (body: object, secret = "test-revalidate-secret") => {
  const response = await POST(
    new NextRequest("http://site.test/api/revalidate", {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      body: JSON.stringify(body),
    })
  );
  return { status: response.status, tags: revalidateTag.mock.calls.map(([tag]) => tag) };
};

it("refreshes everything that shows photos when one changes in the media library", async () => {
  const change = { event: "media.update", media: { id: 1, focalPoint: { x: 20, y: 30 } } };
  expect(await notify(change)).toEqual({ status: 200, tags: ["pages", "routes", "articles", "magazine-issues"] });
});

it("ignores new photos, which nothing uses yet, and the test button of Strapi", async () => {
  expect((await notify({ event: "media.create", media: { id: 1 } })).tags).toEqual([]);
  expect((await notify({ event: "trigger-test" })).tags).toEqual([]);
});

it("still refreshes entries by their model", async () => {
  expect((await notify({ event: "entry.update", model: "article", entry: { slug: "a" } })).tags).toEqual(["articles", "article:a"]);
});

it("rejects a wrong secret", async () => {
  expect(await notify({ event: "media.update" }, "wrong")).toEqual({ status: 401, tags: [] });
});
