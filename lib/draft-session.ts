import { cookies, draftMode } from "next/headers";
import { env } from "./env";
import { createPreviewToken, verifyPreviewToken } from "./preview-token";

const DRAFT_COOKIE = "__prerender_bypass";
const PASS_COOKIE = "foues-preview";
const PASS_TTL_MS = 60 * 60 * 1000;

/**
 * A preview needs two cookies. Next's Draft Mode cookie bypasses the page
 * cache, but it is the same for everyone, never expires and covers the whole
 * site, so it proves nothing. The pass (`{token}|{path}`) is signed by this
 * site for one page and one hour, and is what grants access to the draft.
 */
export async function isPreviewing(path: string): Promise<boolean> {
  // Checked first: reading cookies would make the cached pages per-request.
  if (!(await draftMode()).isEnabled) return false;

  const pass = (await cookies()).get(PASS_COOKIE)?.value ?? "";
  const separator = pass.indexOf("|");
  if (separator < 0 || pass.slice(separator + 1) !== path) return false;

  return verifyPreviewToken({
    scope: "session",
    path,
    token: pass.slice(0, separator),
    secret: env.previewSecret,
  });
}

/** Call only after checking a draft link for this path. */
export async function startPreview(path: string): Promise<void> {
  if (!env.previewSecret) return;

  (await draftMode()).enable();
  const expires = Date.now() + PASS_TTL_MS;
  const token = createPreviewToken("session", path, expires, env.previewSecret);
  await setCookie(PASS_COOKIE, `${token}|${path}`, new Date(expires));
  await allowPlainHttp();
}

export async function endPreview(): Promise<void> {
  (await draftMode()).disable();
  await setCookie(PASS_COOKIE, "", new Date(0));
  if (!isHttps()) await setCookie(DRAFT_COOKIE, "", new Date(0));
}

function isHttps(): boolean {
  return new URL(env.siteUrl).protocol === "https:";
}

/**
 * Next always marks its cookie `Secure` in production builds, so browsers drop
 * it on a server without TLS (the test environment) and the preview would show
 * published content. There it is re-issued without the flag.
 */
async function allowPlainHttp(): Promise<void> {
  if (isHttps()) return;
  await setCookie(DRAFT_COOKIE, (await cookies()).get(DRAFT_COOKIE)?.value ?? "");
}

async function setCookie(name: string, value: string, expires?: Date): Promise<void> {
  // The CMS shows the site in an iframe: SameSite=None matches Next's cookie.
  const secure = isHttps();
  (await cookies()).set({
    name,
    value,
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/",
    ...(expires ? { expires } : {}),
  });
}
