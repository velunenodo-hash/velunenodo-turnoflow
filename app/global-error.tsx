"use client";

import { useEffect } from "react";
import { logError } from "../lib/log";
import "./globals.css";
import StatusScreen from "./StatusScreen";

import { NOMBRE_PLATAFORMA } from "../lib/marca";
// Último recurso: se rompió la base de toda la página. Reemplaza al diseño general, por eso trae
// su propio <html> y sus estilos.
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    logError("mostrar la aplicación", error);
  }, [error]);

  return (
    <html lang="es">
      <body className="flex min-h-screen flex-col">
        <title>Algo salió mal | {NOMBRE_PLATAFORMA}</title>
        <StatusScreen
          kind="broken"
          eyebrow="Ups"
          title="Algo salió mal"
          message="No pudimos abrir la página. Probá de nuevo en un momento."
          action={
            <button type="button" onClick={() => unstable_retry()} className="ui-btn ui-btn-primary w-full">
              Reintentar
            </button>
          }
        />
      </body>
    </html>
  );
}
