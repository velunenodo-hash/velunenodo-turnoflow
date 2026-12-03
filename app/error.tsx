"use client";

import Link from "next/link";
import { useEffect } from "react";
import { logError } from "../lib/log";

type Props = { error: Error & { digest?: string }; unstable_retry: () => void };

// Aviso amable para cuando una pantalla se rompe, en lugar de dejarla en blanco. Lo usan este archivo
// y los error.tsx de cada parte del sitio, cada uno con su mensaje.
export function ErrorScreen({ error, unstable_retry, action, message }: Props & { action: string; message: string }) {
  useEffect(() => {
    logError(action, error);
  }, [action, error]);

  return (
    <main className="theme-dark relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16">
      <div className="ui-glow" />

      <div role="alert" className="ui-card-glass relative w-full max-w-md p-8 text-center">
        <p className="ui-eyebrow">Ups</p>

        <h1 className="ui-section-title mt-3">Algo salió mal</h1>

        <p className="ui-lead mt-4">{message}</p>

        <button type="button" onClick={() => unstable_retry()} className="ui-btn ui-btn-primary mt-8 w-full">
          Reintentar
        </button>

        <Link href="/" className="ui-btn ui-btn-outline mt-3 w-full">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}

export default function ErrorPage(props: Props) {
  return <ErrorScreen {...props} action="mostrar la pantalla" message="No pudimos mostrar esta pantalla. Probá de nuevo en un momento." />;
}
