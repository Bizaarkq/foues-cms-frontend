/**
 * GET /api/preview?path&status&token — entry point of the "Preview" button in
 * the CMS. Checks the signed link, switches Draft Mode and opens the page.
 */

import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { setDraftSession } from "@/lib/draft-session";
import { env } from "@/lib/env";
import { verifyPreviewToken } from "@/lib/preview-token";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const path = params.get("path") ?? "";

  // "//host" would redirect to another site.
  const isLocalPath = path.startsWith("/") && !path.startsWith("//");
  if (!isLocalPath || !verifyPreviewToken(path, params.get("token") ?? "", env.previewSecret)) {
    return new Response("El enlace de vista previa no es válido o ya venció.", { status: 401 });
  }

  await setDraftSession(params.get("status") !== "published");
  redirect(path);
}
