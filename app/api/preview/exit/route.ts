/** GET /api/preview/exit — leaves Draft Mode and returns to the public site. */

import { redirect } from "next/navigation";
import { setDraftSession } from "@/lib/draft-session";

export async function GET() {
  await setDraftSession(false);
  redirect("/");
}
