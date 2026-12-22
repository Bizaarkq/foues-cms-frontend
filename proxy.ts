/**
 * proxy.ts — Next.js 16 proxy (previously middleware.ts).
 *
 * Responsibilities: Server-Action rate limiter, and sending visitors with a
 * session cookie to the per-request variant of the page (public pages are cached).
 * Limits POST requests carrying the next-action header to 30 per minute per IP — campus users share one public IP.
 *
 * Auth enforcement lives in the Server Component (app/[[...slug]]/page.tsx)
 * after getPageByPath() resolves route.visibility from Strapi.
 */

import { NextRequest, NextResponse } from 'next/server';
import { PASS_COOKIE } from '@/lib/draft-session';
import { env } from '@/lib/env';
import { LIVE_EDITOR_HEADER } from '@/lib/live-editor';
import { verifyPreviewPass } from '@/lib/preview-token';
import { hasSessionVariant, isSessionCookie, SESSION_VIEW_PREFIX } from '@/lib/session-view';

// ---------------------------------------------------------------------------
// Rate limiter state (Server Actions only)
// ---------------------------------------------------------------------------

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const timestamps = new Map<string, number[]>();
let lastCleanup = 0;

/** Drops IPs with no requests inside the window — otherwise the map grows for
 *  as long as the process lives (one entry per distinct client IP ever seen). */
function pruneStaleIps(windowStart: number): void {
  for (const [ip, times] of timestamps) {
    const alive = times.filter((t) => t > windowStart);
    if (alive.length === 0) {
      timestamps.delete(ip);
    } else {
      timestamps.set(ip, alive);
    }
  }
}

/** The visual editor renders on every pause in typing, so it is not limited. */
function isLiveEditor({ nextUrl, cookies }: NextRequest): boolean {
  if (nextUrl.pathname !== '/preview') return false;
  const pass = cookies.get(PASS_COOKIE)?.value ?? '';
  return verifyPreviewPass(pass, nextUrl.searchParams.get('path') ?? '', env.previewSecret);
}

// ---------------------------------------------------------------------------
// Proxy function
// ---------------------------------------------------------------------------

export function proxy(request: NextRequest): NextResponse {
  // --- Rate limiter (Server Actions only) ---
  const isServerAction =
    request.method === 'POST' && request.headers.has('next-action');

  if (isServerAction && isLiveEditor(request)) {
    const headers = new Headers(request.headers);
    headers.set(LIVE_EDITOR_HEADER, '1');
    return NextResponse.next({ request: { headers } });
  }

  if (isServerAction) {
    // Use the RIGHTMOST x-forwarded-for hop, not the leftmost: the leftmost
    // value is whatever the client sent and is trivially spoofable (an
    // attacker can rotate fake XFF values to evade the cap — notably
    // relevant now that Server Actions accept bodies up to 16 MB). The
    // rightmost value is appended by our own trusted reverse proxy and
    // cannot be forged by the client.
    const ip =
      request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ??
      request.headers.get('x-real-ip') ??
      'unknown';

    const now = Date.now();
    const windowStart = now - RATE_WINDOW_MS;

    // Amortised cleanup: at most once per window, O(ips) — keeps the map
    // bounded by the number of IPs active in the last minute.
    if (now - lastCleanup > RATE_WINDOW_MS) {
      lastCleanup = now;
      pruneStaleIps(windowStart);
    }

    const reqs = (timestamps.get(ip) ?? []).filter((t) => t > windowStart);

    if (reqs.length >= RATE_MAX_REQUESTS) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    reqs.push(now);
    timestamps.set(ip, reqs);
  }

  // --- Session variant ---
  const { pathname } = request.nextUrl;

  // Internal prefix: only reachable through the rewrite below.
  if (pathname === SESSION_VIEW_PREFIX || pathname.startsWith(`${SESSION_VIEW_PREFIX}/`)) {
    return new NextResponse(null, { status: 404 });
  }

  // Routing only, not authentication: the cookie is not verified here. The
  // variant validates it, and an invalid one renders the anonymous page.
  if (
    hasSessionVariant(pathname) &&
    request.cookies.getAll().some(({ name }) => isSessionCookie(name))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === '/' ? SESSION_VIEW_PREFIX : `${SESSION_VIEW_PREFIX}${pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Run on all paths except static files and images (Next.js internals).
    // Auth exemption logic is handled inside the proxy function above.
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
