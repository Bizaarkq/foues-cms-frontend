/** Embedded map, shared by both map blocks. */
export function MapFrame({ src, title, className }: { src: string; title: string; className: string }) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-[var(--radius-foues-card)] bg-[var(--color-foues-surface-sunken)] ${className}`}
    >
      <iframe
        src={src}
        title={title}
        className="absolute inset-0 h-full w-full"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        sandbox="allow-scripts allow-same-origin allow-popups"
        allowFullScreen
      />
    </div>
  );
}
