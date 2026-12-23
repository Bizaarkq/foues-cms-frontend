"use client";

/**
 * app/error.tsx — runtime error boundary for the whole route tree (the
 * public face of a 500). Client component by Next.js contract: receives
 * the error and a reset() that re-renders the failed segment.
 *
 * The digest (Next's server-side error correlation id) is surfaced as fine
 * print so a visitor can report something actionable to soporte.
 */

import { buttonClass } from "@/components/ui/Button";
import { useEffect } from "react";
import { ErrorScreen } from "@/components/ErrorScreen";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server logs have the full stack; this correlates the client report.
    console.error("[error-boundary]", error.digest ?? error.message);
  }, [error]);

  return (
    <ErrorScreen
      code="500"
      eyebrow="Error del servidor"
      title="Algo salió mal"
      message="Ocurrió un error inesperado al cargar esta página. Reintentá en unos segundos; si el problema sigue, avisanos."
      actions={
        <button
          type="button"
          onClick={reset}
          className={buttonClass("secondary")}
        >
          Reintentar
        </button>
      }
      footnote={
        error.digest ? (
          <p>
            Código de referencia: <code className="font-mono">{error.digest}</code>
          </p>
        ) : undefined
      }
    />
  );
}
