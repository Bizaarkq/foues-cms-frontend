/**
 * GET /api/preview?path&status&token[&live] — entry point of the "Preview" button in
 * the CMS. Checks the signed link, starts or ends the preview and opens the page.
 * With `live`, a draft opens in the visual editor view (app/preview).
 */

import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { endPreview, startPreview } from "@/lib/draft-session";
import { env } from "@/lib/env";
import { verifyPreviewToken } from "@/lib/preview-token";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const path = params.get("path") ?? "";
  const scope = params.get("status") === "published" ? "published" : "draft";
  const token = params.get("token") ?? "";

  // "//host" would redirect to another site.
  const isLocalPath = path.startsWith("/") && !path.startsWith("//");
  if (!isLocalPath || !verifyPreviewToken({ scope, path, token, secret: env.previewSecret })) {
    return new Response("El enlace de vista previa no es válido o ya venció.", { status: 401 });
  }

  if (scope === "draft") await startPreview(path);
  else await endPreview();
  if (scope === "draft" && params.has("live")) {
    redirect(`/preview?${new URLSearchParams({ path })}`);
  }
  redirect(path);
}
