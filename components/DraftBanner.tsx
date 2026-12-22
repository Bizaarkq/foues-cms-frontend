/** Fixed notice shown while an editor browses the site in Draft Mode. */
export function DraftBanner() {
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] mx-auto flex w-fit items-center gap-3 rounded-b-lg px-4 py-1.5 text-sm font-semibold text-white shadow-lg"
      style={{ backgroundColor: "var(--color-foues-navy)" }}
    >
      Vista previa del borrador
      {/* Plain anchor: a prefetched <Link> would leave the preview by itself. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/api/preview/exit" className="underline">
        Salir
      </a>
    </div>
  );
}
