/**
 * Request header set by proxy.ts on visual editor requests, which skip the
 * Server Action rate limit. Any action that writes data must refuse them:
 * Next.js runs every action from any page, so a preview pass would lift its limit.
 */
export const LIVE_EDITOR_HEADER = "x-live-editor";
