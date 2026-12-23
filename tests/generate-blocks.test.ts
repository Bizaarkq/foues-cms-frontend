import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { generateBlocks } from "@/scripts/generate-blocks.mjs";

let cms: string;

function put(path: string, content: unknown) {
  const file = join(cms, "src", path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(content));
}

const zone = (components: string[]) => ({
  attributes: {
    content: { type: "dynamiczone", components },
    blocks: { type: "dynamiczone", components },
  },
});

function zones(page: string[], group = page) {
  put("api/page/content-types/page/schema.json", zone(page));
  put("api/block-group/content-types/block-group/schema.json", zone(group));
}

beforeEach(() => {
  cms = mkdtempSync(join(tmpdir(), "cms-"));
});
afterEach(() => rmSync(cms, { recursive: true, force: true }));

describe("generateBlocks", () => {
  it("selects every field of a block, expanding media and nested components", () => {
    zones(["blocks.hero-page"]);
    put("components/blocks/hero-page.json", {
      attributes: {
        title: { type: "string" },
        image: { type: "media" },
        buttons: { type: "component", component: "elements.button", repeatable: true },
      },
    });
    put("components/elements/button.json", { attributes: { label: { type: "string" } } });

    const source = generateBlocks(cms, {}).replace(/\s+/g, " ");
    expect(source).toContain('ComponentBlocksHeroPage: "blocks.hero-page"');
    expect(source).toContain(
      "... on ComponentBlocksHeroPage { title image { documentId url alternativeText width height focalPoint mime name } buttons { label } }"
    );
    expect(source).toContain('"blocks.hero-page": "title" | "image" | "buttons";');
  });

  it("uses the declared selection for a relation", () => {
    zones(["blocks.form"]);
    put("components/blocks/form.json", { attributes: { form: { type: "relation" } } });
    expect(generateBlocks(cms, { "blocks.form.form": "documentId title" })).toContain(
      "form { documentId title }"
    );
  });

  it("fails when a relation has no declared selection", () => {
    zones(["blocks.form"]);
    put("components/blocks/form.json", { attributes: { form: { type: "relation" } } });
    expect(() => generateBlocks(cms, {})).toThrow("blocks.form.form");
  });

  it("fails when a page block other than a section is missing from block groups", () => {
    zones(["blocks.cta", "blocks.section"], []);
    put("components/blocks/cta.json", { attributes: { title: { type: "string" } } });
    put("components/blocks/section.json", { attributes: {} });
    expect(() => generateBlocks(cms, {})).toThrow("blocks.cta");
  });

  it("describes the empty value of each field and which ones are relations", () => {
    zones(["blocks.form"]);
    put("components/blocks/form.json", {
      attributes: {
        title: { type: "string" },
        photo: { type: "media" },
        photos: { type: "media", multiple: true },
        items: { type: "component", component: "elements.button", repeatable: true },
        form: { type: "relation", relation: "oneToOne", target: "api::form.form" },
        groups: { type: "relation", relation: "oneToMany", target: "api::form.form" },
      },
    });
    put("components/elements/button.json", { attributes: { label: { type: "string" } } });

    const source = generateBlocks(cms, { "blocks.form.form": "id", "blocks.form.groups": "id" });
    expect(source).toContain(
      '"blocks.form": { title: null, photo: null, photos: [], items: [], form: null, groups: [] },'
    );
    expect(source).toContain('"blocks.form": ["form", "groups"],');
  });
});
