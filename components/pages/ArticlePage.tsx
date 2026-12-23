/**
 * Article detail — fixed route /articulos/{slug} (segment in Spanish, es-SV site).
 *
 * Public by design: articles are the faculty's official information channel,
 * so no visibility/role gate applies (unlike CMS-driven routes). This static
 * segment takes precedence over the [[...slug]] catch-all, making "articulos"
 * a reserved path segment (a CMS route with that path would be shadowed).
 *
 * `params` is a Promise in Next.js 16 — must be awaited (page.md file convention).
 * Navbar/footer come from getPageByPath("/") — the unified query returns them
 * even when the route itself is irrelevant, reusing the home cache entry.
 */

import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Calendar } from "lucide-react";
import { getArticleBySlug, getPageByPath } from "@/lib/strapi";
import { mediaUrl, mediaAlt } from "@/lib/media";
import {
  absoluteUrl,
  jsonLdScriptProps,
  stripMarkdown,
  truncateDescription,
} from "@/lib/seo";
import { env } from "@/lib/env";
import type { Viewer } from "@/lib/viewer";
import { DefaultLayout } from "@/components/sdui/layouts/DefaultLayout";
import MarkdownContent from "@/components/sdui/MarkdownContent";
import { formatDate } from "@/lib/format-date";
import type { Article } from "@/types/collections";

// POST fetches are not memoized by Next (only GET), so dedupe the
// generateMetadata + page render calls with React cache().
const getArticle = cache((slug: string) => getArticleBySlug(slug));

const CATEGORY_LABELS: Record<Article["category"], string> = {
  news: "Noticia",
  event: "Evento",
};

/** Fecha es-SV: la del evento cuando aplica, si no la de publicación. */
function articleDate(article: Article): string | null {
  const iso =
    article.category === "event" && article.event_date
      ? article.event_date
      : article.publishedAt;
  if (!iso) return null;
  return formatDate(iso);
}

/** Meta description: CMS excerpt, else the article body stripped of markdown. */
function articleDescription(article: Article): string | undefined {
  if (article.excerpt) return article.excerpt;
  if (article.content) return truncateDescription(stripMarkdown(article.content));
  return undefined;
}

export interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function articleMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return {};

  const description = articleDescription(article);
  const canonical = absoluteUrl(`/articulos/${slug}`);
  const imgUrl = mediaUrl(article.image);

  return {
    title: article.Title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: article.Title,
      description,
      url: canonical,
      publishedTime: article.publishedAt ?? undefined,
      images: imgUrl
        ? [
            {
              url: imgUrl,
              alt: mediaAlt(article.image, article.Title),
              ...(article.image?.width != null ? { width: article.image.width } : {}),
              ...(article.image?.height != null ? { height: article.image.height } : {}),
            },
          ]
        : undefined,
    },
  };
}

export async function ArticlePage({ params, viewer }: ArticlePageProps & { viewer: Viewer }) {
  const { slug } = await params;

  const [article, chrome] = await Promise.all([
    getArticle(slug),
    getPageByPath("/"),
  ]);

  // Missing slug or unpublished article (the query only returns published).
  if (!article) notFound();

  const imgUrl = mediaUrl(article.image);
  const imgAlt = mediaAlt(article.image, article.Title);
  const formattedDate = articleDate(article);

  const articleUrl = absoluteUrl(`/articulos/${slug}`);
  const description = articleDescription(article);
  const newsArticleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.Title,
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    ...(description ? { description } : {}),
    ...(imgUrl ? { image: [imgUrl] } : {}),
    mainEntityOfPage: articleUrl,
    publisher: {
      "@type": "EducationalOrganization",
      name: "Facultad de Odontología — Universidad de El Salvador",
      url: env.siteUrl,
    },
  };

  return (
    <DefaultLayout navbar={chrome.navbar} footer={chrome.footer} viewer={viewer}>
      <script {...jsonLdScriptProps(newsArticleJsonLd)} />
      <article className="foues-shell py-[var(--block-space)] [--shell-max:56rem]">
        {/* Back link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium mb-6 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-foues-accent)] rounded"
          style={{ color: "var(--color-foues-text-secondary)" }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al inicio
        </Link>

        {/* Header */}
        <header className="mb-6">
          <span
            className="text-base font-medium"
            style={{ color: "var(--color-foues-accent)" }}
          >
            {CATEGORY_LABELS[article.category] ?? CATEGORY_LABELS.news}
          </span>
          <h1
            className="mt-2 text-balance text-[clamp(2rem,1.4rem+2.4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em]"
            style={{ color: "var(--color-foues-heading)" }}
          >
            {article.Title}
          </h1>
          {formattedDate && (
            <p
              className="mt-4 flex items-center gap-2"
              style={{ color: "var(--color-foues-text-secondary)" }}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {formattedDate}
            </p>
          )}
          {article.excerpt && (
            <p
              className="mt-4 text-pretty text-xl leading-relaxed"
              style={{ color: "var(--color-foues-text-body)" }}
            >
              {article.excerpt}
            </p>
          )}
        </header>

        {/* Hero image */}
        {imgUrl && (
          <div className="relative mb-8 aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-foues-panel)]">
            <Image
              src={imgUrl}
              alt={imgAlt}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 896px) 100vw, 896px"
            />
          </div>
        )}

        {/* Body */}
        {article.content && (
          <MarkdownContent
            content={article.content}
            className="prose prose-lg max-w-none pb-12"
          />
        )}
      </article>
    </DefaultLayout>
  );
}
