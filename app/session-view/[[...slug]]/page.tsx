import { SitePage, sitePageMetadata, type SitePageProps } from "@/components/pages/SitePage";
import { auth } from "@/lib/auth";

/** Per-request page for visitors with a session cookie (rewritten by proxy.ts). */
export const dynamic = "force-dynamic";

export const generateMetadata = async (props: SitePageProps) => sitePageMetadata(props, await auth());

export default async function Page(props: SitePageProps) {
  return <SitePage {...props} viewer={await auth()} />;
}
