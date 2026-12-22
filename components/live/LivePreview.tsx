"use client";

import { startTransition, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { renderLiveBlocks } from "@/app/actions/render-live";
import { BlockErrorBoundary } from "./BlockErrorBoundary";

/** Marks messages of the visual editor; the CMS plugin uses the same value. */
const SOURCE = "foues-visual-editor";

interface LivePreviewProps {
  path: string;
  /** The only origin allowed to send content. */
  cmsOrigin: string;
  /** The saved draft, one node per block. */
  initialBlocks: ReactNode[];
}

/**
 * Page content that follows the CMS form while someone edits it.
 *
 * Messages from the CMS: `content` (blocks) and `select` (index).
 * Messages to the CMS: `ready`, `select` (index) and `expired`.
 */
export function LivePreview({ path, cmsOrigin, initialBlocks }: LivePreviewProps) {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<"ok" | "expired" | "failed">("ok");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // One render at a time; while it runs only the latest content is kept.
    let next: { content: unknown } | null = null;
    let running = false;
    let active = true;

    async function run() {
      if (running) return;
      running = true;
      while (next && active) {
        const { content } = next;
        next = null;
        try {
          const rendered = await renderLiveBlocks(path, content);
          if (!active) break;
          if (rendered) startTransition(() => setBlocks(rendered));
          else window.parent.postMessage({ source: SOURCE, type: "expired" }, cmsOrigin);
          setStatus(rendered ? "ok" : "expired");
        } catch {
          if (active) setStatus("failed");
        }
      }
      running = false;
    }

    function onMessage({ origin, source, data }: MessageEvent) {
      if (origin !== cmsOrigin || source !== window.parent || data?.source !== SOURCE) return;
      if (data.type === "content") {
        next = { content: data.blocks };
        void run();
      }
      if (data.type === "select" && Number.isInteger(data.index)) {
        setSelected(data.index);
        root.current?.children[data.index]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    window.addEventListener("message", onMessage);
    window.parent.postMessage({ source: SOURCE, type: "ready" }, cmsOrigin);
    return () => {
      active = false;
      window.removeEventListener("message", onMessage);
    };
  }, [path, cmsOrigin]);

  // The menu and the footer sit outside this component, and following a link
  // or sending a form would leave the editor.
  useEffect(() => {
    function stayHere(event: Event) {
      const target = event.target as Element;
      if (event.type === "submit" || target.closest("a[href], button[type=submit]")) {
        event.preventDefault();
        if (event.type === "submit") event.stopPropagation();
      }
    }
    document.addEventListener("click", stayHere, true);
    document.addEventListener("submit", stayHere, true);
    return () => {
      document.removeEventListener("click", stayHere, true);
      document.removeEventListener("submit", stayHere, true);
    };
  }, []);

  function select(event: MouseEvent) {
    const block = (event.target as Element).closest("[data-live-block]");
    if (!block) return;
    const index = Number(block.getAttribute("data-live-block"));
    setSelected(index);
    window.parent.postMessage({ source: SOURCE, type: "select", index }, cmsOrigin);
  }

  return (
    <>
      {status !== "ok" && (
        <p
          role="alert"
          className="fixed inset-x-0 top-0 z-[60] mx-auto w-fit rounded-b-lg px-4 py-2 text-sm font-semibold text-white shadow-lg"
          style={{ backgroundColor: "var(--color-foues-navy)" }}
        >
          {status === "expired"
            ? "La sesión de edición venció. Cierra y vuelve a abrir el editor visual."
            : "No se pudo actualizar la vista. Se intentará con el próximo cambio."}
        </p>
      )}
      {/* Selecting with the keyboard happens in the CMS form, which has the focus. */}
      <div ref={root} onClickCapture={select}>
        {blocks.map((block, index) => (
          <div
            key={index}
            data-live-block={index}
            data-selected={index === selected || undefined}
            className="relative cursor-pointer after:pointer-events-none after:absolute after:inset-0 after:z-10 after:border-[var(--color-foues-accent)] empty:m-4 empty:rounded empty:border empty:border-dashed empty:p-6 empty:text-center empty:text-sm empty:before:content-['Bloque_sin_contenido'] hover:after:border-2 hover:after:border-dashed data-selected:after:border-4 data-selected:after:border-solid"
          >
            <BlockErrorBoundary>{block}</BlockErrorBoundary>
          </div>
        ))}
      </div>
    </>
  );
}
