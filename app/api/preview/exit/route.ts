/** GET /api/preview/exit — leaves Draft Mode and returns to the public site. */

import { redirect } from "next/navigation";
import { endPreview } from "@/lib/draft-session";

export async function GET() {
  await endPreview();
  redirect("/");
}
