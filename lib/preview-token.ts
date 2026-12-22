import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * What a token grants. "draft" and "published" are links issued by the CMS;
 * "session" is the cookie this site issues after checking a draft link.
 */
export type PreviewScope = "draft" | "published" | "session";

function sign(scope: PreviewScope, path: string, expires: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${scope}\n${path}\n${expires}`).digest();
}

/** `{expiresMs}.{hmac}`, the same format as `src/utils/preview-url.ts` in foues-cms-api. */
export function createPreviewToken(
  scope: PreviewScope,
  path: string,
  expires: number,
  secret: string
): string {
  return `${expires}.${sign(scope, path, String(expires), secret).toString("hex")}`;
}

/** Value of the cookie that lets one browser preview one page: `{token}|{path}`. */
export function createPreviewPass(path: string, expires: number, secret: string): string {
  return `${createPreviewToken("session", path, expires, secret)}|${path}`;
}

export function verifyPreviewPass(pass: string, path: string, secret: string | null): boolean {
  const separator = pass.indexOf("|");
  if (separator < 0 || pass.slice(separator + 1) !== path) return false;
  return verifyPreviewToken({ scope: "session", path, token: pass.slice(0, separator), secret });
}

interface PreviewTokenCheck {
  scope: PreviewScope;
  path: string;
  token: string;
  secret: string | null;
  now?: number;
}

/** True when the token was signed for this scope and path and has not expired. */
export function verifyPreviewToken({
  scope,
  path,
  token,
  secret,
  now = Date.now(),
}: PreviewTokenCheck): boolean {
  if (!secret) return false;

  const [expires, signature] = token.split(".");
  if (!signature || !(Number(expires) > now)) return false;

  const expected = sign(scope, path, expires, secret);
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
