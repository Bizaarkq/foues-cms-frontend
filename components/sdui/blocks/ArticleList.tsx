/**
 * ArticleList — self-fetching async RSC block (magazine-archive pattern).
 *
 * Fetches published articles (newest first, optional category filter) and
 * renders them with the shared card variants. Pagination is path-based:
 * page n > 1 lives at the virtual child `${pagePath}/pagina/${n}` resolved
 * by the catch-all, so every page is its own ISR entry (no searchParams).
 * Detail links always point at the fixed route `/articulos/{slug}`.
 */

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CloudOff, Newspaper } from "lucide-react";
import type { CSSProperties } from "react";
import { getArticles } from "@/lib/strapi";
import { EmptyState } from "@/components/sdui/EmptyState";
import { ArticleListSearch } from "@/components/sdui/blocks/ArticleListSearch";
import { CARD_COMPONENTS, CardDefault } from "@/components/sdui/elements/cards";
import { PaginationNav } from "@/components/sdui/elements/PaginationNav";
import type { ArticleListProps } from "@/types/blocks";
import type { Article } from "@/types/collections";
import { articleDate } from "@/lib/format-date";
import type { CardElement } from "@/types/elements";
import { BlockShell } from "@/components/ui/BlockShell";

function toCard(article: Article): CardElement {
  return {
    title: article.Title,
    description: article.excerpt,
    image: article.image,
    url: article.slug ? `/articulos/${article.slug}` : null,
    tag: articleDate(article),
    customClasses: null,
  };
}

/** Skeleton del grid de tarjetas mientras el RSC async resuelve su fetch. */
function ListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 @2xl:grid-cols-3" aria-hidden>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i}>
          <div className="aspect-[3/2] w-full animate-pulse rounded-[var(--radius-foues-card)] bg-[var(--color-foues-border-subtle)]" />
          <div className="flex flex-col gap-2 pt-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--color-foues-border-subtle)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ArticleList(props: ArticleListProps) {
  return (
    <BlockShell title={props.title}>
      <ArticleListSearch />
      <Suspense fallback={<ListSkeleton />}>
        <ArticleGrid {...props} />
      </Suspense>
    </BlockShell>
  );
}

/** Exported for its tests: static markup cannot wait for a Suspense child. */
export async function ArticleGrid({
  category_filter,
  page_size,
  card_style,
  columns,
  pagePath,
  pageNumber,
}: ArticleListProps) {
  const page = pageNumber ?? 1;
  const pageSize = Math.min(Math.max(page_size ?? 9, 1), 24);

  const result = await getArticles({
    category: category_filter ?? "all",
    page,
    pageSize,
  });

  // A 404 here would make search engines drop a page that still exists.
  if (!result) {
    return (
      <EmptyState icon={CloudOff} message="No pudimos cargar los artículos. Inténtalo de nuevo en unos minutos." />
    );
  }
  const { articles, pagination } = result;

  // Virtual /pagina/{n} paths beyond the last page do not exist.
  if (page > 1 && page > pagination.pageCount) {
    notFound();
  }

  if (articles.length === 0) {
    return <EmptyState icon={Newspaper} message="Todavía no hay artículos publicados." />;
  }

  const CardComponent = CARD_COMPONENTS[card_style] ?? CardDefault;

  // Mobile always collapses to 1 column; from @2xl the CMS-driven count
  // applies via a CSS variable (Tailwind cannot emit dynamic col counts).
  const colCount = Math.min(Math.max(columns ?? 3, 1), 12);
  const gridStyle = {
    "--article-cols": `repeat(${colCount}, minmax(0, 1fr))`,
  } as CSSProperties;

  return (
    <>
      <div
        className="grid grid-cols-1 gap-x-6 gap-y-10 @2xl:[grid-template-columns:var(--article-cols)]"
        style={gridStyle}
      >
        {articles.map((article) => (
          <CardComponent key={article.documentId} item={toCard(article)} columns={colCount} />
        ))}
      </div>
      <PaginationNav
        basePath={pagePath ?? ""}
        currentPage={pagination.page}
        pageCount={pagination.pageCount}
      />
    </>
  );
}
