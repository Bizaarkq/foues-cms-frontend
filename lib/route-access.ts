import { viewerRole, type Viewer } from "./viewer";

interface RouteGate {
  visibility: "public" | "requires-login";
  allowedRoles: readonly string[];
}

/**
 * Authoritative access rule for a CMS route:
 * - "requires-login" needs a session.
 * - a non-empty allowedRoles needs a session whose role is listed. Without it
 *   the answer is "not-found": the route is not revealed.
 * The role comes from the JWT; changes apply on the next login (accepted).
 */
export function routeAccess(route: RouteGate, viewer: Viewer): "allow" | "login" | "not-found" {
  const isGated = route.visibility === "requires-login" || route.allowedRoles.length > 0;
  if (!isGated) return "allow";
  if (!viewer) return "login";
  if (route.allowedRoles.length === 0) return "allow";

  const role = viewerRole(viewer);
  return role !== null && route.allowedRoles.includes(role) ? "allow" : "not-found";
}
