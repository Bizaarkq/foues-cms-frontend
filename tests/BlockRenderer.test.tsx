import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { SDUIBlock } from "@/types/blocks";

vi.mock("@/components/sdui/registry", () => ({
  blockRegistry: { "blocks.cta": () => <p>cta</p> },
}));

import { BlockRenderer } from "@/components/sdui/BlockRenderer";

it("reports a block it cannot render and still renders the others", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const blocks = [
    { __component: "ComponentBlocksNuevo" },
    { __component: "blocks.cta" },
  ] as unknown as SDUIBlock[];

  expect(renderToStaticMarkup(<BlockRenderer blocks={blocks} pagePath="/x" />)).toBe("<p>cta</p>");
  expect(error).toHaveBeenCalledWith(expect.stringContaining("ComponentBlocksNuevo"));
  expect(error).toHaveBeenCalledWith(expect.stringContaining("/x"));
});
