import Image from "next/image";
import type { StaffSectionProps, StaffMemberItem } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { mediaUrl, mediaAlt } from "@/lib/media";

/** First letters of the name and surname, without titles such as "Dra." */
function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => word && !word.endsWith("."));
  const last = words.length > 2 ? words[words.length - (words.length > 3 ? 2 : 1)] : words[1];
  return ((words[0] ?? name).charAt(0) + (last?.charAt(0) ?? "")).toUpperCase();
}

function StaffCard({ member }: { member: StaffMemberItem }) {
  const url = mediaUrl(member.foto);

  return (
    <li>
      <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[var(--radius-foues-card)] bg-[var(--color-foues-tint)]">
        {url ? (
          <Image
            src={url}
            alt={mediaAlt(member.foto, member.nombre)}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover object-top"
          />
        ) : (
          <span
            className="font-display text-5xl font-semibold tracking-[-0.03em] text-[var(--color-foues-accent)]"
            aria-hidden="true"
          >
            {initials(member.nombre)}
          </span>
        )}
      </div>
      <h3 className="mt-4 text-lg font-semibold leading-snug tracking-[-0.01em] text-[var(--color-foues-text-strong)]">
        {member.nombre}
      </h3>
      <p className="mt-0.5 text-[0.9375rem] text-[var(--color-foues-text-secondary)]">{member.cargo}</p>
      {member.descripcion && (
        <p className="mt-2 text-pretty text-sm leading-relaxed text-[var(--color-foues-text-muted)]">
          {member.descripcion}
        </p>
      )}
    </li>
  );
}

export default function StaffSection({ titulo, unidad }: StaffSectionProps) {
  if (!unidad || unidad.miembros.length === 0) return null;

  return (
    <BlockShell title={titulo ?? unidad.nombre}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 @2xl:grid-cols-3 @2xl:gap-x-6 @5xl:grid-cols-4">
        {unidad.miembros.map((member) => (
          <StaffCard key={member.documentId} member={member} />
        ))}
      </ul>
    </BlockShell>
  );
}
