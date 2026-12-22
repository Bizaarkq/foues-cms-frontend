import type { Session } from "next-auth";

/**
 * Who a page is rendered for. `null` = anonymous.
 *
 * Pages receive it as a prop and never call auth() themselves: reading the
 * session makes a route per-request, and public pages are cached. See
 * "Caching" in CLAUDE.md.
 */
export type Viewer = Session | null;

export function viewerRole(viewer: Viewer): string | null {
  return viewer?.user?.role?.key ?? null;
}
