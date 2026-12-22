import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { createPreviewPass } from "@/lib/preview-token";
import { proxy } from "@/proxy";

vi.mock("next/headers", () => ({}));

const post = (ip: string) =>
  proxy(
    new NextRequest("http://site.test/contacto", {
      method: "POST",
      headers: { "next-action": "abc", "x-forwarded-for": ip },
    })
  ).status;

it("allows 30 submissions a minute from one shared IP and then answers 429", () => {
  const statuses = Array.from({ length: 31 }, () => post("10.0.0.9"));
  expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
  expect(statuses[30]).toBe(429);
  expect(post("10.0.0.10")).toBe(200);
});

it("does not limit the visual editor, only while its pass is valid", () => {
  const render = (pass: string, ip: string) => {
    const statuses = Array.from({ length: 31 }, () =>
      proxy(
        new NextRequest("http://site.test/preview?path=/a", {
          method: "POST",
          headers: { "next-action": "abc", "x-forwarded-for": ip, cookie: `foues-preview=${pass}` },
        })
      ).status
    );
    return statuses[30];
  };
  const pass = (path: string, expires: number) =>
    encodeURIComponent(createPreviewPass(path, expires, "test-preview-secret"));

  expect(render(pass("/a", Date.now() + 60_000), "10.0.1.1")).toBe(200);
  expect(render(pass("/b", Date.now() + 60_000), "10.0.1.2")).toBe(429);
  expect(render(pass("/a", Date.now() - 1), "10.0.1.3")).toBe(429);
  expect(render("forged", "10.0.1.4")).toBe(429);
});

it("marks the requests it does not limit, so other actions can refuse them", () => {
  const pass = encodeURIComponent(createPreviewPass("/a", Date.now() + 60_000, "test-preview-secret"));
  const mark = (path: string) =>
    proxy(
      new NextRequest(`http://site.test${path}`, {
        method: "POST",
        headers: { "next-action": "abc", "x-forwarded-for": "10.0.2.1", cookie: `foues-preview=${pass}` },
      })
    ).headers.get("x-middleware-request-x-live-editor");

  expect(mark("/preview?path=/a")).toBe("1");
  expect(mark("/preview?path=/b")).toBeNull();
  expect(mark("/a")).toBeNull();
});

describe("session variant", () => {
  const visit = (path: string, cookie?: string) =>
    proxy(new NextRequest(`http://site.test${path}`, { headers: cookie ? { cookie } : {} }));
  const rewrite = (path: string, cookie?: string) => {
    const target = visit(path, cookie).headers.get("x-middleware-rewrite");
    return target && new URL(target).pathname + new URL(target).search;
  };

  it("leaves visitors without a session on the cached pages", () => {
    expect(rewrite("/servicios")).toBeNull();
    expect(rewrite("/servicios", "foues=1; authjs.csrf-token=x")).toBeNull();
  });

  it.each([
    "authjs.session-token=x",
    "__Secure-authjs.session-token=x",
    "__Secure-authjs.session-token.0=x; __Secure-authjs.session-token.1=y",
  ])("sends %s to the per-request variant", (cookie) => {
    expect(rewrite("/servicios?a=1", cookie)).toBe("/session-view/servicios?a=1");
    expect(rewrite("/", cookie)).toBe("/session-view");
    expect(rewrite("/revista/ed-1", cookie)).toBe("/session-view/revista/ed-1");
  });

  it.each(["/api/auth/session", "/login", "/preview", "/sitemap.xml", "/robots.txt"])(
    "does not rewrite %s",
    (path) => {
      expect(rewrite(path, "authjs.session-token=x")).toBeNull();
    }
  );

  it("hides the internal prefix from direct visits", () => {
    expect(visit("/session-view/servicios").status).toBe(404);
    expect(visit("/session-view", "authjs.session-token=x").status).toBe(404);
    expect(visit("/session-viewer").status).toBe(200);
  });
});
