/**
 * BlockRenderer — iterates blocks[] and dispatches each to its registered component.
 *
 * REQ-N03: Unknown __component values render nothing and are logged, no error thrown.
 * Decision #3: Registry map lookup is O(1).
 */

import { blockRegistry, type BlockComponent } from "./registry";
import type { Viewer } from "@/lib/viewer";
import type { SDUIBlock } from "@/types/blocks";

interface BlockRendererProps {
  blocks: SDUIBlock[];
  /**
   * Path of the page being rendered (e.g. "/quienes-somos/revista").
   * Injected into every block as an extra prop so location-aware blocks
   * (magazine-archive, article-list) can build links relative to where they live.
   */
  pagePath?: string;
  /**
   * 1-based page number when rendering a virtual `{pagePath}/pagina/{n}`
   * child path. Injected into every block (article-list paginates on it).
   */
  pageNumber?: number;
  /** Who the page is rendered for. Injected into every block. */
  viewer?: Viewer;
}

export function BlockRenderer({ blocks, pagePath, pageNumber = 1, viewer = null }: BlockRendererProps) {
  return (
    <>
      {blocks.map((block, index) => {
        // The CMS may be ahead of this build and send a block it does not know.
        const Component: BlockComponent | undefined = (
          blockRegistry as Record<string, BlockComponent>
        )[block.__component];
        if (!Component) {
          console.error(
            `[sdui] No component for block "${block.__component}" on ${pagePath ?? "unknown page"}: it was not rendered. Run \`pnpm blocks:sync\`.`
          );
          return null;
        }
        return (
          <Component
            key={`${block.__component}-${index}`}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            {...(block as any)}
            pagePath={pagePath}
            pageNumber={pageNumber}
            viewer={viewer}
          />
        );
      })}
    </>
  );
}
