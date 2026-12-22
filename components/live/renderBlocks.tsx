import type { ReactNode } from "react";
import { BlockRenderer } from "@/components/sdui/BlockRenderer";
import type { SDUIBlock } from "@/types/blocks";

/** One node per block, so the live view can select and isolate each of them. */
export function renderBlocks(blocks: SDUIBlock[], path: string): ReactNode[] {
  return blocks.map((block, index) => (
    <BlockRenderer key={index} blocks={[block]} pagePath={path} />
  ));
}
