"use client";

import { startTransition, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { renderLiveBlocks } from "@/app/actions/render-live";
import { BlockErrorBoundary } from "./BlockErrorBoundary";
import { AddFirstBlock, BlockTools, type BlockAction } from "./BlockTools";

/** Marks messages of the visual editor; the CMS plugin uses the same value. */
const SOURCE = "foues-visual-editor";

/** `select` moves the selection along with the change that caused the update. */
interface LiveContent {
  blocks: unknown;
  /** Name of each block in the CMS form; null when it cannot be edited. */
  keys: string[] | null;
  select?: number | null;
}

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
 * Messages from the CMS: `content` (see LiveContent) and `select` (index).
 * Messages to the CMS: `ready`, `expired`, `select` (index) and `action`
 * (action, key). Actions name the block by key because the page may be a moment
 * behind the form, where the same position can already hold another block.
 */
export function LivePreview({ path, cmsOrigin, initialBlocks }: LivePreviewProps) {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<"ok" | "expired" | "failed">("ok");
  const [keys, setKeys] = useState<string[] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const scrollTo = useRef<number | null>(null);

  useEffect(() => {
    // One render at a time; while it runs only the latest content is kept.
    let next: LiveContent | null = null;
    let running = false;
    let active = true;

    async function run() {
      if (running) return;
      running = true;
      while (next && active) {
        const content = next;
        next = null;
        try {
          const rendered = await renderLiveBlocks(path, content.blocks);
          if (!active) break;
          if (rendered) {
            const { select } = content;
            startTransition(() => {
              setBlocks(rendered);
              setKeys(content.keys);
              if (select === undefined) return;
              scrollTo.current = select;
              setSelected(select);
            });
          } else window.parent.postMessage({ source: SOURCE, type: "expired" }, cmsOrigin);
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
        // A change that was not rendered yet still decides the selection.
        const select = data.select === undefined ? next?.select : data.select;
        next = { blocks: data.blocks, keys: data.keys ?? null, select };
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

  useEffect(() => {
    if (scrollTo.current === null) return;
    root.current?.children[scrollTo.current]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    scrollTo.current = null;
  }, [blocks]);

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
    const target = event.target as Element;
    const block = target.closest("[data-live-block]");
    if (!block || target.closest("[data-live-tools]")) return;
    const index = Number(block.getAttribute("data-live-block"));
    setSelected(index);
    window.parent.postMessage({ source: SOURCE, type: "select", index }, cmsOrigin);
  }

  function act(action: BlockAction, key: string | null) {
    window.parent.postMessage({ source: SOURCE, type: "action", action, key }, cmsOrigin);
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
      {keys?.length === 0 && <AddFirstBlock onAdd={() => act("add", null)} />}
      {/* Selecting with the keyboard happens in the CMS form, which has the focus. */}
      <div ref={root} onClickCapture={select}>
        {/* The scroll margins keep the tools clear of the header and the theme button. */}
        {blocks.map((block, index) => (
          <div
            key={index}
            data-live-block={index}
            data-selected={index === selected || undefined}
            className="relative scroll-mb-24 scroll-mt-32 cursor-pointer after:pointer-events-none after:absolute after:inset-0 after:z-10 after:border-[var(--color-foues-accent)] empty:m-4 empty:rounded empty:border empty:border-dashed empty:p-6 empty:text-center empty:text-sm empty:before:content-['Bloque_sin_contenido'] has-[>[data-live-tools]:only-child]:min-h-24 has-[>[data-live-tools]:only-child]:p-6 has-[>[data-live-tools]:only-child]:text-sm has-[>[data-live-tools]:only-child]:before:content-['Bloque_sin_contenido'] hover:after:border-2 hover:after:border-dashed data-selected:after:border-4 data-selected:after:border-solid"
          >
            <BlockErrorBoundary>{block}</BlockErrorBoundary>
            {keys && index === selected && (
              <BlockTools
                isFirst={index === 0}
                isLast={index === blocks.length - 1}
                onAction={(action) => act(action, keys[index])}
                onAddFirst={() => act("add", null)}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
