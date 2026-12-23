import { viewerRole, type Viewer } from "./viewer";

export interface RouteGate {
  visibility: "public" | "requires-login";
  allowedRoles: readonly string[];
  /** Sections above the route. A restricted section restricts everything under it. */
  ancestors?: readonly RouteGate[];
}

const isRestricted = (gate: RouteGate) =>
  gate.visibility === "requires-login" || gate.allowedRoles.length > 0;

const gatesOf = (route: RouteGate): readonly RouteGate[] => [route, ...(route.ancestors ?? [])];

/** Whether the route, or a section above it, is closed to anonymous visitors. */
export function isGated(route: RouteGate): boolean {
  return gatesOf(route).some(isRestricted);
}

/**
 * Authoritative access rule for a CMS route:
 * - "requires-login" needs a session.
 * - a non-empty allowedRoles needs a session whose role is listed. Without it
 *   the answer is "not-found": the route is not revealed.
 * The same applies to every section above the route, as the menu already does.
 * The role comes from the JWT; changes apply on the next login (accepted).
 */
export function routeAccess(route: RouteGate, viewer: Viewer): "allow" | "login" | "not-found" {
  if (!isGated(route)) return "allow";
  if (!viewer) return "login";

  const role = viewerRole(viewer);
  const allowed = gatesOf(route).every(
    ({ allowedRoles }) => allowedRoles.length === 0 || (role !== null && allowedRoles.includes(role))
  );
  return allowed ? "allow" : "not-found";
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
