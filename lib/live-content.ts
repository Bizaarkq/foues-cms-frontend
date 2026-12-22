import { z } from "zod";
import { BLOCK_RELATIONS, EMPTY_BLOCKS, type BlockUid } from "@/lib/generated/blocks";
import type { SDUIBlock } from "@/types/blocks";

/**
 * Unsaved page content sent by the visual editor of the CMS
 * (`src/plugins/visual-editor` in foues-cms-api builds the same shape).
 */
const liveBlock = z.object({
  component: z.string(),
  /** Position of this block in the saved draft; null when it was just added. */
  saved: z.number().int().nonnegative().nullable(),
  fields: z.record(z.string(), z.unknown()),
});
export type LiveBlock = z.infer<typeof liveBlock>;

const MAX_BLOCKS = 200;

export function parseLiveBlocks(value: unknown): LiveBlock[] | null {
  const result = z.array(liveBlock).max(MAX_BLOCKS).safeParse(value);
  return result.success ? result.data : null;
}

/**
 * Blocks to render for what is on the editor's screen. Relations come from the
 * saved draft: the editor only knows their ids, so a changed relation shows
 * after saving. Positions match the input, unknown blocks included, because
 * the editor selects blocks by position.
 */
export function mergeLiveContent(saved: SDUIBlock[], live: LiveBlock[]): SDUIBlock[] {
  return live.map(({ component, saved: savedIndex, fields }) => {
    const merged: Record<string, unknown> = { __component: component };
    if (!Object.hasOwn(EMPTY_BLOCKS, component)) return merged as SDUIBlock;

    const uid = component as BlockUid;
    const savedBlock = savedIndex === null ? undefined : saved[savedIndex];
    const savedFields = (
      savedBlock?.__component === component ? savedBlock : {}
    ) as Record<string, unknown>;

    for (const [name, empty] of Object.entries(EMPTY_BLOCKS[uid])) {
      const source = BLOCK_RELATIONS[uid]?.includes(name) ? savedFields : fields;
      merged[name] = source[name] ?? empty;
    }
    return merged as SDUIBlock;
  });
}
