import { MagazineEditionPage, magazineEditionMetadata, type MagazineEditionPageProps } from "@/components/pages/MagazineEditionPage";
import { auth } from "@/lib/auth";

/** Per-request page for visitors with a session cookie (rewritten by proxy.ts). */
export const dynamic = "force-dynamic";

export const generateMetadata = magazineEditionMetadata;

export default async function Page(props: MagazineEditionPageProps) {
  return <MagazineEditionPage {...props} viewer={await auth()} />;
}
