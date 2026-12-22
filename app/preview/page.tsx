/**
 * /preview?path=… — the page as the visual editor of the CMS shows it: the
 * draft inside the real layout, updated with what is being typed. Embedded by
 * `src/plugins/visual-editor` (foues-cms-api) and opened through /api/preview,
 * which grants the pass checked here. "preview" is a reserved path in the CMS.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LivePreview } from "@/components/live/LivePreview";
import { renderBlocks } from "@/components/live/renderBlocks";
import { DefaultLayout } from "@/components/sdui/layouts/DefaultLayout";
import { FullWidthLayout } from "@/components/sdui/layouts/FullWidthLayout";
import { isPreviewing } from "@/lib/draft-session";
import { env } from "@/lib/env";
import { getPageByPath } from "@/lib/strapi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editor visual",
  robots: { index: false, follow: false },
};

interface PreviewPageProps {
  searchParams: Promise<{ path?: string | string[] }>;
}

export default async function PreviewPage({ searchParams }: PreviewPageProps) {
  const { path } = await searchParams;
  if (typeof path !== "string" || !(await isPreviewing(path))) notFound();

  const { route, navbar, footer } = await getPageByPath(path, { draft: true });
  if (!route?.page) notFound();

  const Layout = route.page.layout === "full-width" ? FullWidthLayout : DefaultLayout;
  return (
    <Layout navbar={navbar} footer={footer} viewer={null}>
      <LivePreview
        path={path}
        cmsOrigin={new URL(env.strapi.publicUrl).origin}
        initialBlocks={renderBlocks(route.page.content, path)}
      />
    </Layout>
  );
}
