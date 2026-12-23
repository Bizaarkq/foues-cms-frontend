"use client";

/**
 * MagazineArchiveClient — browser side of the magazine archive block.
 *
 * Receives the ready + published editions already resolved to serialisable
 * data by the RSC (cover URLs made absolute server-side) and renders the
 * cover-card grid with a client-side search box: editions filter by title
 * or edition number, case- and accent-insensitive. No extra fetches — the
 * archive is fully loaded, searching only narrows what is shown.
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, SearchX } from "lucide-react";
import { matchesSearch } from "@/lib/search";
import { BlockSearchInput } from "@/components/sdui/BlockSearchInput";
import { formatDate } from "@/lib/format-date";
import { EmptyState } from "@/components/sdui/EmptyState";

export interface ArchiveIssue {
  documentId: string;
  slug: string;
  title: string;
  number: number | null;
  date: string | null;
  coverUrl: string | null;
}

export function MagazineArchiveClient({ issues }: { issues: ArchiveIssue[] }) {
  const [query, setQuery] = useState("");

  const q = query.trim();
  const filtered = q
    ? issues.filter(
        (issue) =>
          matchesSearch(issue.title, q) ||
          (issue.number !== null && matchesSearch(`edición ${issue.number}`, q))
      )
    : issues;

  return (
    <div className="flex flex-col gap-6">
      <BlockSearchInput
        value={query}
        onChange={setQuery}
        label="Buscar ediciones"
        placeholder="Buscar por título o número de edición"
      />

      {q && filtered.length > 0 && (
        <p
          className="text-sm font-semibold"
          style={{ color: "var(--color-foues-heading)" }}
          aria-live="polite"
        >
          {filtered.length} {filtered.length === 1 ? "edición encontrada" : "ediciones encontradas"}{" "}
          para &ldquo;{q}&rdquo;
        </p>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          message={`No se encontraron ediciones para "${q}".`}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 @2xl:grid-cols-3 @2xl:gap-x-6 @5xl:grid-cols-4">
          {filtered.map((issue) => (
            <Link
              key={issue.documentId}
              href={`/revista/${issue.slug}`}
              className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-foues-accent)]"
            >
              <div className="flex h-full flex-col">
                {issue.coverUrl ? (
                  <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-[10px] shadow-[0_1px_2px_rgb(0_0_0/0.12),0_12px_28px_-14px_rgb(0_0_0/0.35)]">
                    <Image
                      src={issue.coverUrl}
                      alt={`Portada de ${issue.title}`}
                      fill
                      className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                      sizes="(max-width:640px) 100vw, (max-width:768px) 50vw, (max-width:1280px) 33vw, 25vw"
                    />
                  </div>
                ) : (
                  <div
                    className="flex aspect-[3/4] w-full shrink-0 rounded-[10px] items-center justify-center"
                    style={{ background: "var(--color-foues-tint)" }}
                    aria-hidden="true"
                  >
                    <BookOpen
                      className="h-16 w-16"
                      style={{ color: "var(--color-foues-text-muted)" }}
                    />
                  </div>
                )}

                <div className="flex flex-col gap-0.5 pt-4">
                  {issue.number !== null && (
                    <span
                      className="text-sm"
                      style={{ color: "var(--color-foues-text-muted)" }}
                    >
                      Edición {issue.number}
                    </span>
                  )}
                  <h3
                    className="line-clamp-2 text-lg font-semibold leading-snug tracking-[-0.01em]"
                    style={{ color: "var(--color-foues-text-base)" }}
                  >
                    {issue.title}
                  </h3>
                  {issue.date && (
                    <span
                      className="text-sm"
                      style={{ color: "var(--color-foues-text-secondary)" }}
                    >
                      {formatDate(issue.date, { year: "numeric", month: "long" })}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
