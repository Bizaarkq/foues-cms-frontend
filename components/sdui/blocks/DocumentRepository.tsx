/**
 * DocumentRepository — self-fetching async RSC block (stage 1, read-only).
 *
 * Placed in a page's content zone via the SDUI block registry. Repository
 * content is never shown to anonymous visitors — the session gate runs
 * before any Strapi fetch. For logged-in users, categories + documents are
 * fetched WITHOUT role filtering (cached fetch, tags: ["documents"]) and
 * then filtered per request against the session role. A category is
 * visible when the session can either READ it (allowedRoles empty → any
 * logged-in user; else role ∈ allowedRoles — mirrors the navbar's
 * routeAccess pattern) OR UPLOAD to it (canUploadToCategory) —
 * an upload-only role must still see the category to reach its upload
 * form, even though the documents list itself stays read-rule-gated.
 *
 * Downloads never expose the raw Strapi upload URL — links point at the
 * token-holding proxy `/api/documents/{documentId}`, which re-validates the
 * role gate server-to-server before streaming the file.
 *
 * Stage 2: each category section header shows a "Subir documento" button
 * at its top-right when canUploadToCategory() passes for the current
 * session — this is a UI-visibility check only, `upload-ticket/route.ts`
 * re-validates authoritatively. The button expands DocumentUploadSection's
 * inline panel between the header and the document list (client wrapper:
 * trigger + collapsible panel + DocumentUploadForm), so a long document
 * list no longer has to be scrolled past to reach the form. Read-only
 * viewers get plain RSC markup — the client wrapper only mounts when the
 * session can upload.
 */

import { Suspense } from "react";
import { FileText } from "lucide-react";
import { viewerRole } from "@/lib/viewer";
import { getDocumentRepositoryData, getSiteSettings } from "@/lib/strapi";
import { canReadCategory, canUploadToCategory } from "@/lib/document-upload-rule";
import { EmptyState } from "@/components/sdui/EmptyState";
import {
  DocumentRepositoryClient,
  type RepoClientCategory,
} from "@/components/sdui/blocks/DocumentRepositoryClient";
import type { DocumentRepositoryProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { ButtonLink } from "@/components/ui/Button";
import { SplitPanel } from "@/components/ui/SplitPanel";

/** Skeleton mientras el RSC async resuelve el fetch de categorías/documentos. */
function RepositorySkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="rounded-[var(--radius-foues-card)] border border-[var(--color-foues-hairline)] bg-[var(--color-foues-surface-raised)] p-6">
          <div className="mb-4 h-5 w-1/3 animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
          <div className="flex flex-col gap-2">
            <div className="h-4 w-full animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shown to visitors without a session: the repository is never sent to them. */
function LoginPrompt({ title }: { title?: string | null }) {
  return (
    <SplitPanel title={title || "Documentos"}>
      <p className="text-lg leading-relaxed text-[var(--color-foues-text-body)]">
        Inicia sesión para ver los documentos disponibles.
      </p>
      <div className="mt-6">
        <ButtonLink label="Iniciar sesión" url="/login" />
      </div>
    </SplitPanel>
  );
}

export default async function DocumentRepository(props: DocumentRepositoryProps) {
  const viewer = props.viewer ?? null;
  if (!viewer) {
    return <LoginPrompt title={props.title} />;
  }

  const roleKey = viewerRole(viewer);
  // Fetched once here (not inside DocumentUploadForm) so the limit arrives
  // only as a server-resolved prop — see lib/strapi.ts getSiteSettings().
  const { maxUploadMb } = await getSiteSettings();

  return (
    <BlockShell title={props.title || "Documentos"}>
      <Suspense fallback={<RepositorySkeleton />}>
        <RepositoryContent {...props} roleKey={roleKey} maxUploadMb={maxUploadMb} />
      </Suspense>
    </BlockShell>
  );
}

async function RepositoryContent({
  categories: selectedCategories,
  roleKey,
  maxUploadMb,
}: DocumentRepositoryProps & { roleKey: string | null; maxUploadMb: number }) {
  const categoryIds = (selectedCategories ?? []).map((c) => c.documentId);
  const { categories, documents } = await getDocumentRepositoryData(
    categoryIds.length > 0 ? categoryIds : undefined
  );

  // Visibility gate: a category shows up if the session can either read its
  // documents OR upload to it — an upload-only role (in uploadRoles but not
  // allowedRoles) must still see the category to reach its upload form, even
  // though the documents list itself stays gated to the read rule.
  const visibleCategories = categories.filter(
    (c) => canReadCategory(c, roleKey) || canUploadToCategory(c, roleKey)
  );

  if (visibleCategories.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        message="No hay documentos disponibles para tu perfil por el momento."
      />
    );
  }

  // Serialisable payload for the client component (search + rendering).
  // Gate invariant: an upload-only category (canRead false) gets an EMPTY
  // documents array — its list data must never reach the browser.
  const clientCategories: RepoClientCategory[] = visibleCategories.map((category) => {
    const canRead = canReadCategory(category, roleKey);
    return {
      documentId: category.documentId,
      name: category.name,
      description: category.description,
      canRead,
      canUpload: canUploadToCategory(category, roleKey),
      documents: canRead
        ? documents
            .filter((d) => d.categoryId === category.documentId)
            .map((d) => ({
              documentId: d.documentId,
              title: d.title,
              publishedAt: d.publishedAt,
              fileSize: d.file?.size ?? null,
              hasFile: d.file !== null,
            }))
        : [],
    };
  });

  return <DocumentRepositoryClient categories={clientCategories} maxUploadMb={maxUploadMb} />;
}
