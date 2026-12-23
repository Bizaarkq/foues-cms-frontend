import Image from "next/image";
import type { StaffSectionProps, StaffMemberItem } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import { mediaUrl, mediaAlt, mediaPosition } from "@/lib/media";

/** First letters of the first two names, without titles ("Dra.") or particles ("de la"). */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word && !/^(dra?|lic|ing|mtr[oa]|msc|del?|las?|los|y)$|\.$/i.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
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
            sizes="(min-width:1280px) 286px, (min-width:1100px) 25vw, (min-width:740px) 33vw, 50vw"
            className="object-cover object-top"
            style={{ objectPosition: mediaPosition(member.foto) }}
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
