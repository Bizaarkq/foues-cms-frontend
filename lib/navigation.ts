import { routeAccess } from "@/lib/route-access";
import type { Viewer } from "@/lib/viewer";
import type { RouteNavItem } from "@/types/page";

/** Link target of a menu entry. Null for headers and entries without a published page. */
export function navHref(item: RouteNavItem): string | null {
  return item.type !== "header" && item.hasPage ? item.path : null;
}

/**
 * Drops what the visitor cannot open, with everything under it, and then the
 * entries that lead nowhere: no page of their own and nothing left under them.
 * They come back by themselves when the page is published.
 */
function reachable(items: RouteNavItem[], viewer: Viewer): RouteNavItem[] {
  return items
    .filter((item) => routeAccess(item, viewer) === "allow")
    .map((item) => ({ ...item, children: reachable(item.children, viewer) }))
    .filter((item) => navHref(item) !== null || item.children.length > 0);
}

/** Top-level menu entries: the children of the root containers, in CMS order. */
export function menuItems(roots: RouteNavItem[], viewer: Viewer): RouteNavItem[] {
  return reachable(roots, viewer)
    .flatMap((root) => root.children)
    .sort((a, b) => a.order - b.order);
}
