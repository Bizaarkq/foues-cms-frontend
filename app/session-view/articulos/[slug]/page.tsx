import { ArticlePage, articleMetadata, type ArticlePageProps } from "@/components/pages/ArticlePage";
import { auth } from "@/lib/auth";

/** Per-request page for visitors with a session cookie (rewritten by proxy.ts). */
export const dynamic = "force-dynamic";

export const generateMetadata = articleMetadata;

export default async function Page(props: ArticlePageProps) {
  return <ArticlePage {...props} viewer={await auth()} />;
}
