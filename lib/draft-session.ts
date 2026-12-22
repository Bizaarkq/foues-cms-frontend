import { cookies, draftMode } from "next/headers";
import { env } from "./env";

const DRAFT_COOKIE = "__prerender_bypass";

/**
 * Turns Next's Draft Mode on or off for this browser.
 *
 * Next always marks the cookie `Secure` in production builds, so browsers drop
 * it on a server without TLS (the test environment) and the preview would show
 * published content. There it is re-issued without the flag.
 */
export async function setDraftSession(enabled: boolean): Promise<void> {
  const draft = await draftMode();
  if (enabled) draft.enable();
  else draft.disable();

  if (new URL(env.siteUrl).protocol === "https:") return;

  const store = await cookies();
  store.set({
    name: DRAFT_COOKIE,
    value: enabled ? (store.get(DRAFT_COOKIE)?.value ?? "") : "",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    ...(enabled ? {} : { expires: new Date(0) }),
  });
}
