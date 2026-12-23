/**
 * MagazineArchive — self-fetching async RSC block.
 *
 * Placed in a page's content zone via the SDUI block registry. Fetches the
 * ready + published issues of the publications selected on the block (none
 * selected = all) and renders a responsive cover-card grid. Edition links
 * point to the dedicated /revista/{slug} route ("revista" is a reserved
 * path segment — the CMS rejects routes that collide with it).
 *
 * getAllReadyMagazineIssues() is called here instead of in the page to keep
 * the archive concern encapsulated inside the block.
 */

import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { getAllReadyMagazineIssues } from "@/lib/strapi";
import { mediaUrl } from "@/lib/media";
import { EmptyState } from "@/components/sdui/EmptyState";
import { MagazineArchiveClient } from "@/components/sdui/blocks/MagazineArchiveClient";
import type { MagazineArchiveProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";

/** Skeleton del grid de portadas mientras el RSC async resuelve su fetch. */
function ArchiveSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 @2xl:grid-cols-3 @2xl:gap-x-6 @5xl:grid-cols-4" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i}>
          <div className="aspect-[3/4] w-full animate-pulse rounded-[10px] bg-[var(--color-foues-border-subtle)]" />
          <div className="flex flex-col gap-2 pt-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MagazineArchive(props: MagazineArchiveProps) {
  return (
    <BlockShell title={props.title || "Publicaciones"}>
      <Suspense fallback={<ArchiveSkeleton />}>
        <ArchiveGrid {...props} />
      </Suspense>
    </BlockShell>
  );
}

async function ArchiveGrid({ publications }: MagazineArchiveProps) {
  const publicationIds = (publications ?? []).map((p) => p.documentId);
  const issues = await getAllReadyMagazineIssues(
    publicationIds.length > 0 ? publicationIds : undefined
  );

  if (issues.length === 0) {
    return <EmptyState icon={BookOpen} message="Todavía no hay ediciones publicadas." />;
  }

  // Resolve media URLs server-side (mediaUrl reads server env) and hand the
  // grid to the client component, which owns the search box + filtering.
  const resolved = issues.map((issue) => ({
    documentId: issue.documentId,
    slug: issue.slug,
    title: issue.title,
    number: issue.number,
    date: issue.date,
    coverUrl: issue.cover ? mediaUrl(issue.cover) : null,
  }));

  return <MagazineArchiveClient issues={resolved} />;
}
