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

/** Not a valid Strapi uid, so no session role can match it. */
const ROLE_WITHOUT_KEY = "?";

/**
 * Keys of an allowed-roles relation. A role without a key stays in the list:
 * dropping it would leave an empty list, which means "no restriction".
 */
export function roleKeys(roles: readonly { key: string | null }[]): string[] {
  return roles.map((role) => role.key || ROLE_WITHOUT_KEY);
}
