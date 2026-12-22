import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Checks a preview link issued by the CMS (`src/utils/preview-url.ts` in
 * foues-cms-api). The token is `{expiresMs}.{hmac}` and covers the path, so a
 * leaked link opens one page for a few minutes and never exposes the secret.
 */
export function verifyPreviewToken(
  path: string,
  token: string,
  secret: string | null,
  now: number = Date.now()
): boolean {
  if (!secret) return false;

  const [expires, signature] = token.split(".");
  if (!signature || !(Number(expires) > now)) return false;

  const expected = createHmac("sha256", secret).update(`${path}\n${expires}`).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
