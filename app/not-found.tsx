/**
 * app/not-found.tsx — 404 for unknown routes (and explicit notFound() calls
 * from the catch-all). Renders inside the root layout, so the theme vars
 * from ThemeVars are available and dark mode just works.
 */

import type { Metadata } from "next";
import { ErrorScreen } from "@/components/ErrorScreen";

export const metadata: Metadata = {
  title: "Página no encontrada — FOUES",
};

export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      eyebrow="Página no encontrada"
      title="Esta página no existe"
      message="La dirección que buscas no existe o fue movida. Revisa el enlace, o vuelve al inicio y navega desde el menú."
    />
  );
}
