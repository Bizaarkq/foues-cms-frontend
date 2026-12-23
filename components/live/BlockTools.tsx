"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";

/** Changes the CMS form can make to a block; `add` puts a new one after it. */
export type BlockAction = "up" | "down" | "duplicate" | "remove" | "add";

interface BlockToolsProps {
  isFirst: boolean;
  isLast: boolean;
  onAction: (action: BlockAction) => void;
  onAddFirst: () => void;
}

// Large targets: the CMS shows the page scaled down.
const TOOL =
  "flex h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40";
const GROUND = "rounded-full bg-[var(--color-foues-ground)] shadow-lg ring-1 ring-white/40";

function Tool({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={TOOL}>
      {children}
    </button>
  );
}

/** Buttons over the selected block. They only ask; the CMS form makes the change. */
export function BlockTools({ isFirst, isLast, onAction, onAddFirst }: BlockToolsProps) {
  return (
    <div data-live-tools>
      {isFirst && (
        <div className={`absolute left-1/2 top-1 z-20 -translate-x-1/2 ${GROUND}`}>
          <Tool label="Agregar un bloque encima" onClick={onAddFirst}>
            <Plus className="h-5 w-5" aria-hidden />
          </Tool>
        </div>
      )}
      <div role="toolbar" aria-label="Acciones del bloque" className={`absolute right-3 top-3 z-20 flex p-1 ${GROUND}`}>
        <Tool label="Subir bloque" disabled={isFirst} onClick={() => onAction("up")}>
          <ArrowUp className="h-5 w-5" aria-hidden />
        </Tool>
        <Tool label="Bajar bloque" disabled={isLast} onClick={() => onAction("down")}>
          <ArrowDown className="h-5 w-5" aria-hidden />
        </Tool>
        <Tool label="Duplicar bloque" onClick={() => onAction("duplicate")}>
          <Copy className="h-5 w-5" aria-hidden />
        </Tool>
        <Tool label="Eliminar bloque" onClick={() => onAction("remove")}>
          <Trash2 className="h-5 w-5" aria-hidden />
        </Tool>
      </div>
      <div className={`absolute -bottom-5 left-1/2 z-20 -translate-x-1/2 ${GROUND}`}>
        <Tool label="Agregar un bloque debajo" onClick={() => onAction("add")}>
          <Plus className="h-5 w-5" aria-hidden />
        </Tool>
      </div>
    </div>
  );
}

/** The way in on a page without blocks. */
export function AddFirstBlock({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex justify-center py-3">
      <button
        type="button"
        onClick={onAdd}
        className={`flex min-h-11 items-center gap-2 px-5 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-foues-accent)] ${GROUND}`}
      >
        <Plus className="h-5 w-5" aria-hidden />
        Agregar el primer bloque
      </button>
    </div>
  );
}
