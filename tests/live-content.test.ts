import { describe, expect, it } from "vitest";
import { mergeLiveContent, parseLiveBlocks } from "@/lib/live-content";
import type { SDUIBlock } from "@/types/blocks";

const saved = [
  { __component: "blocks.cta", title: "Old", description: "Text", buttons: [{ label: "Go" }] },
  { __component: "blocks.form", title: "Contact", submit_label: null, form: { documentId: "f1" } },
] as unknown as SDUIBlock[];

describe("mergeLiveContent", () => {
  it("shows what is being typed, in the order of the editor", () => {
    const result = mergeLiveContent(saved, [
      { component: "blocks.form", saved: 1, fields: { title: "Write to us" } },
      { component: "blocks.cta", saved: 0, fields: { title: "New", buttons: [] } },
    ]);
    expect(result).toEqual([
      { __component: "blocks.form", title: "Write to us", submit_label: null, form: { documentId: "f1" } },
      { __component: "blocks.cta", title: "New", description: null, buttons: [] },
    ]);
  });

  it("gives a block added in the editor every field its component expects", () => {
    expect(mergeLiveContent(saved, [{ component: "blocks.cta", saved: null, fields: {} }])).toEqual([
      { __component: "blocks.cta", title: null, description: null, buttons: [] },
    ]);
    expect(
      mergeLiveContent([], [{ component: "blocks.section", saved: null, fields: { name: "S" } }])
    ).toEqual([{ __component: "blocks.section", name: "S", section_columns: null, children: [] }]);
  });

  it("takes relations from the saved draft, never from the editor", () => {
    const [form] = mergeLiveContent(saved, [
      { component: "blocks.form", saved: 1, fields: { form: { connect: [{ id: 9 }], disconnect: [] } } },
    ]);
    expect(form).toMatchObject({ form: { documentId: "f1" } });
  });

  it("does not take relations from a different kind of block", () => {
    const [form] = mergeLiveContent(saved, [{ component: "blocks.form", saved: 0, fields: {} }]);
    expect(form).toMatchObject({ form: null });
  });

  it("drops fields and blocks this build does not know, keeping positions", () => {
    const result = mergeLiveContent(saved, [
      { component: "blocks.unknown", saved: null, fields: {} },
      { component: "blocks.cta", saved: 0, fields: { title: "A", id: 3, __temp_key__: "a0" } },
    ]);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ __component: "blocks.unknown" });
    expect(result[1]).toEqual({ __component: "blocks.cta", title: "A", description: null, buttons: [] });
  });
});

describe("parseLiveBlocks", () => {
  it("rejects anything that is not a list of blocks", () => {
    expect(parseLiveBlocks("x")).toBeNull();
    expect(parseLiveBlocks([{ component: 1, saved: null, fields: {} }])).toBeNull();
    expect(parseLiveBlocks(Array(201).fill({ component: "blocks.cta", saved: null, fields: {} }))).toBeNull();
    expect(parseLiveBlocks([{ component: "blocks.cta", saved: 0, fields: {} }])).toHaveLength(1);
  });
});
