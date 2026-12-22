import { beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ auth }));
vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: vi.fn() }));

import { GET } from "@/app/api/documents/[documentId]/route";
import { canReadCategory, canUploadToCategory } from "@/lib/document-upload-rule";
import { env } from "@/lib/env";
import { getDocumentCategoryForUpload } from "@/lib/strapi";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
beforeEach(() => {
  fetchMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.mockResolvedValue({ user: { role: { key: "estudiante" } } });
});

const file = { url: "/uploads/a.pdf", name: "a.pdf", mime: "application/pdf", size: 1 };
async function download(category: unknown) {
  fetchMock.mockImplementation(async (url: string) =>
    url.includes("/uploads/")
      ? new Response("%PDF")
      : Response.json({ data: { documentId: "d1", title: "A", file, category } })
  );
  return (await GET(new Request("http://site.test"), { params: Promise.resolve({ documentId: "d1" }) })).status;
}
const sentToken = () => new Headers(fetchMock.mock.calls[0][1].headers).get("authorization");

it("serves a document only to the roles of its category", async () => {
  expect(await download({ allowed_roles: [{ key: "catedratico" }] })).toBe(404);
  expect(await download({ allowed_roles: [{ key: "estudiante" }] })).toBe(200);
  expect(await download({ allowed_roles: [] })).toBe(200);
});

it("keeps a category closed when its only role has no key", async () => {
  expect(await download({ allowed_roles: [{ key: null }] })).toBe(404);
  const roles = [{ key: null }];
  fetchMock.mockImplementation(async () =>
    Response.json({ data: { upload_enabled: true, requires_approval: false, allowed_roles: roles, upload_roles: roles } })
  );
  const category = await getDocumentCategoryForUpload("keyless");
  expect(canUploadToCategory(category!, "estudiante")).toBe(false);
  expect(canReadCategory(category!, "estudiante")).toBe(false);
});

// Strapi drops a relation, without an error, when the token cannot read it.
it("refuses a document when the CMS does not say who may read it", async () => {
  expect(await download({})).toBe(404);
  expect(await download(null)).toBe(404);
});

it("refuses an upload when the CMS does not say who may upload", async () => {
  const category = { upload_enabled: true, requires_approval: false, allowed_roles: [], upload_roles: [] };
  fetchMock.mockImplementation(async () => Response.json({ data: category }));
  expect(await getDocumentCategoryForUpload("c1")).toMatchObject({ uploadEnabled: true });

  for (const relation of ["allowed_roles", "upload_roles"]) {
    fetchMock.mockImplementation(async () => Response.json({ data: { ...category, [relation]: undefined } }));
    expect(await getDocumentCategoryForUpload(`without-${relation}`)).toBeNull();
  }
});

it("reads the roles with the token that has access to them", async () => {
  await download({ allowed_roles: [] });
  expect(sentToken()).toBe(`Bearer ${env.strapi.token}`);
  fetchMock.mockReset().mockResolvedValue(Response.json({ data: null }));
  await getDocumentCategoryForUpload("c2");
  expect(sentToken()).toBe(`Bearer ${env.strapi.token}`);
});
