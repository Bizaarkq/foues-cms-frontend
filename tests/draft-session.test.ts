import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
const draft = { isEnabled: false };

vi.mock("next/headers", () => ({
  draftMode: async () => ({
    get isEnabled() {
      return draft.isEnabled;
    },
    enable: () => {
      draft.isEnabled = true;
      jar.set("__prerender_bypass", "same-for-everyone");
    },
    disable: () => {
      draft.isEnabled = false;
      jar.delete("__prerender_bypass");
    },
  }),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: ({ name, value, expires }: { name: string; value: string; expires?: Date }) =>
      expires && expires.getTime() <= Date.now() ? jar.delete(name) : jar.set(name, value),
  }),
}));
vi.mock("@/lib/env", () => ({ env: { siteUrl: "https://site.test", previewSecret: "s3cret" } }));

const { endPreview, isPreviewing, startPreview } = await import("@/lib/draft-session");

beforeEach(() => {
  jar.clear();
  draft.isEnabled = false;
});
afterEach(() => vi.useRealTimers());

describe("draft session", () => {
  it("previews only the page its link was signed for", async () => {
    await startPreview("/");
    expect(await isPreviewing("/")).toBe(true);
    expect(await isPreviewing("/posgrado")).toBe(false);
  });

  it("needs more than Next's Draft Mode cookie", async () => {
    await startPreview("/posgrado");
    const [passName] = [...jar.keys()].filter((name) => name !== "__prerender_bypass");
    jar.delete(passName);
    expect(await isPreviewing("/posgrado")).toBe(false);
    jar.set(passName, "9999999999999.00|/posgrado");
    expect(await isPreviewing("/posgrado")).toBe(false);
  });

  it("expires after an hour", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    await startPreview("/posgrado");
    vi.setSystemTime(Date.now() + 59 * 60_000);
    expect(await isPreviewing("/posgrado")).toBe(true);
    vi.setSystemTime(Date.now() + 2 * 60_000);
    expect(await isPreviewing("/posgrado")).toBe(false);
  });

  it("ends on exit", async () => {
    await startPreview("/");
    await endPreview();
    expect(await isPreviewing("/")).toBe(false);
    expect(jar.size).toBe(0);
  });
});
