import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPreviewToken, verifyPreviewToken } from "@/lib/preview-token";
import { getPageByPath } from "@/lib/strapi";

const SECRET = "s3cret";
const NOW = 1_800_000_000_000;

function sign(path: string, expires: number, secret = SECRET, scope = "draft") {
  const signature = createHmac("sha256", secret).update(`${scope}\n${path}\n${expires}`).digest("hex");
  return `${expires}.${signature}`;
}

describe("verifyPreviewToken", () => {
  const verify = (token: string, secret: string | null = SECRET) =>
    verifyPreviewToken({ scope: "draft", path: "/posgrado", token, secret, now: NOW });

  it("accepts a token signed for this path", () => {
    expect(verify(sign("/posgrado", NOW + 1000))).toBe(true);
  });

  it.each([
    ["another path", sign("/", NOW + 1000)],
    ["another secret", sign("/posgrado", NOW + 1000, "x")],
    ["a published link", sign("/posgrado", NOW + 1000, SECRET, "published")],
    ["a session token", createPreviewToken("session", "/posgrado", NOW + 1000, SECRET)],
    ["an expired token", sign("/posgrado", NOW - 1)],
    ["an edited expiry", `${NOW + 9999}.${sign("/posgrado", NOW + 1000).split(".")[1]}`],
    ["garbage", "nope"],
    ["an empty token", ""],
  ])("rejects %s", (_name, token) => {
    expect(verify(token)).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    expect(verify(sign("/posgrado", NOW + 1000, ""), null)).toBe(false);
  });

  // Keep in sync with foues-cms-api/tests/preview-url.test.ts
  it("matches the signature the CMS generates", () => {
    const token = "1800000000000.9587bbd1980bcdfdc75e360b167f9de777934574ed8cc069fd63f098ee16cce6";
    expect(
      verifyPreviewToken({ scope: "draft", path: "/posgrado", token, secret: SECRET, now: NOW - 1 })
    ).toBe(true);
  });
});

describe("getPageByPath draft option", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset().mockImplementation(async () =>
      Response.json({ data: { routeByPath: [], navTree: [], mobileNavbar: null, footer: null } })
    );
  });

  it("asks for the draft and never caches it", async () => {
    await getPageByPath("/", { draft: true });
    const init = fetchMock.mock.calls[0][1];
    expect(JSON.parse(init.body).variables).toEqual({ path: "/", status: "DRAFT" });
    expect(init.cache).toBe("no-store");
    expect(init.next).toBeUndefined();
  });

  it("asks for published content with the shared cache by default", async () => {
    await getPageByPath("/");
    const init = fetchMock.mock.calls[0][1];
    expect(JSON.parse(init.body).variables).toEqual({ path: "/", status: "PUBLISHED" });
    expect(init.next).toEqual({ revalidate: 86400, tags: ["page:/", "pages", "routes"] });
  });
});
