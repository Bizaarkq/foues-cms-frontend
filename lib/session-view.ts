/**
 * Internal prefix of the per-request variant of the site's pages. proxy.ts
 * rewrites visitors that carry a session cookie to it; it is never a public
 * URL. Reserved in the CMS (`route` lifecycles in foues-cms-api).
 */
export const SESSION_VIEW_PREFIX = "/session-view";

/** Auth.js cookie, plain or `__Secure-`, whole or split in numbered chunks. */
const SESSION_COOKIE = /^(__Secure-)?authjs\.session-token(\.\d+)?$/;

export function isSessionCookie(name: string): boolean {
  return SESSION_COOKIE.test(name);
}

const WITHOUT_VARIANT = /^\/(api|login|preview|_next|sitemap\.xml|robots\.txt)(\/|$)/;

/** True for the pages that exist in both variants. */
export function hasSessionVariant(pathname: string): boolean {
  return !WITHOUT_VARIANT.test(pathname);
}
