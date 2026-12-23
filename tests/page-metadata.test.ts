import { beforeEach, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined }),
  draftMode: async () => ({ isEnabled: false }),
}));
vi.mock("@/lib/auth", () => ({ auth: async () => null, signOut: async () => {} }));

import { sitePageMetadata } from "@/components/pages/SitePage";
import type { Viewer } from "@/lib/viewer";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const load = (visibility: string, viewer: Viewer) => {
  const seo = { meta_title: null, meta_description: "Resumen interno", no_index: false, og_image: null };
  const page = { documentId: "p", title: "Actas", layout: "default", seo, content: [] };
  const route = { documentId: "r", path: "/actas", label: "Actas", visibility, allowed_roles: [], parent: null, page };
  fetchMock.mockResolvedValue(
    Response.json({ data: { routeByPath: [route], navTree: [], mobileNavbar: null, footer: null } })
  );
  return sitePageMetadata({ params: Promise.resolve({ slug: ["actas"] }) }, viewer);
};

beforeEach(() => vi.resetModules());

it("does not describe a closed page to a visitor who cannot open it", async () => {
  expect(JSON.stringify(await load("requires_login", null))).not.toMatch(/Actas|Resumen/);
});

it("describes it to a visitor who can, and to everyone when it is public", async () => {
  const member = { user: { role: null } } as unknown as Viewer;
  expect((await load("requires_login", member)).title).toBe("Actas");
  expect((await load("public", null)).description).toBe("Resumen interno");
});
