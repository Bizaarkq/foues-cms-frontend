// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const renderLiveBlocks = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/render-live", () => ({ renderLiveBlocks }));

import { LivePreview } from "@/components/live/LivePreview";

const CMS = "http://cms.test";
const SOURCE = "foues-visual-editor";
const scrollIntoView = vi.fn();
let sent: unknown[];

beforeEach(() => {
  sent = [];
  scrollIntoView.mockReset();
  Element.prototype.scrollIntoView = scrollIntoView;
  renderLiveBlocks.mockReset().mockImplementation(async (_path, blocks: string[]) => blocks.map((b) => <p key={b}>{b}</p>));
  // In jsdom the page is its own parent, so messages to the CMS end up here.
  vi.spyOn(window, "postMessage").mockImplementation((message: unknown) => void sent.push(message));
  render(<LivePreview path="/x" cmsOrigin={CMS} initialBlocks={[<p key="a">A</p>, <p key="b">B</p>]} />);
  sent = [];
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const receive = (data: object) =>
  act(async () => {
    window.dispatchEvent(new MessageEvent("message", { origin: CMS, source: window, data: { source: SOURCE, ...data } }));
  });

describe("LivePreview block tools", () => {
  it("offers no tools until the CMS says the content can be edited", async () => {
    fireEvent.click(screen.getByText("A"));
    expect(screen.queryByRole("button")).toBeNull();
    await receive({ type: "content", blocks: ["A", "B"], keys: null });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("asks the CMS to change the selected block, naming it by key", async () => {
    await receive({ type: "content", blocks: ["A", "B"], keys: ["a0", "a1"] });
    fireEvent.click(screen.getByText("B"));
    sent = [];

    fireEvent.click(screen.getByRole("button", { name: "Subir bloque" }));
    fireEvent.click(screen.getByRole("button", { name: "Duplicar bloque" }));
    fireEvent.click(screen.getByRole("button", { name: "Eliminar bloque" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar un bloque debajo" }));
    expect(sent).toEqual(
      ["up", "duplicate", "remove", "add"].map((action) => ({ source: SOURCE, type: "action", action, key: "a1" }))
    );
  });

  it("does not move the first block up or the last one down", async () => {
    await receive({ type: "content", blocks: ["A", "B"], keys: ["a0", "a1"] });
    fireEvent.click(screen.getByText("A"));
    expect(screen.getByRole("button", { name: "Subir bloque" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Bajar bloque" })).toHaveProperty("disabled", false);
    fireEvent.click(screen.getByText("B"));
    expect(screen.getByRole("button", { name: "Bajar bloque" })).toHaveProperty("disabled", true);
  });

  it("adds a block before the first one and on an empty page", async () => {
    await receive({ type: "content", blocks: ["A", "B"], keys: ["a0", "a1"] });
    fireEvent.click(screen.getByText("B"));
    expect(screen.queryByRole("button", { name: "Agregar un bloque encima" })).toBeNull();
    fireEvent.click(screen.getByText("A"));
    sent = [];
    fireEvent.click(screen.getByRole("button", { name: "Agregar un bloque encima" }));
    expect(sent).toEqual([{ source: SOURCE, type: "action", action: "add", key: null }]);

    await receive({ type: "content", blocks: [], keys: [] });
    sent = [];
    fireEvent.click(screen.getByRole("button", { name: "Agregar el primer bloque" }));
    expect(sent).toEqual([{ source: SOURCE, type: "action", action: "add", key: null }]);
  });

  it("selects the block a change was about once it is on the page", async () => {
    await receive({ type: "content", blocks: ["A", "B", "New"], keys: ["a0", "a1", "a2"], select: 2 });
    expect(screen.getByText("New").closest("[data-live-block]")?.hasAttribute("data-selected")).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);

    // Typing afterwards must not move the page.
    await receive({ type: "content", blocks: ["A", "B", "Newer"], keys: ["a0", "a1", "a2"] });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);

    await receive({ type: "content", blocks: ["A", "B"], keys: ["a0", "a1"], select: null });
    expect(document.querySelector("[data-selected]")).toBeNull();
  });
});
