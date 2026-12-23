import type { LucideIcon as LucideIconType } from "lucide-react";

/**
 * EmptyState — estado vacío consistente para bloques SDUI.
 * Ícono + mensaje; reemplaza los textos pelados
 * tipo "No hay contenido disponible".
 */
export function EmptyState({
  icon: Icon,
  message,
}: {
  icon: LucideIconType;
  message: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-foues-card)] border border-dashed border-[var(--color-foues-border-input)] px-6 py-8">
      <Icon className="h-6 w-6 shrink-0 text-[var(--color-foues-accent)]" aria-hidden="true" />
      <p className="text-[var(--color-foues-text-secondary)]">{message}</p>
    </div>
  );
}
