"use client";

import Link from "next/link";
import { useEffect } from "react";

// Si una pantalla se rompe, se muestra esto en lugar de quedar en blanco.
export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="theme-dark relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16">
      <div className="ui-glow" />

      <div role="alert" className="ui-card-glass relative w-full max-w-md p-8 text-center">
        <p className="ui-eyebrow">Ups</p>

        <h1 className="ui-section-title mt-3">Algo salió mal</h1>

        <p className="ui-lead mt-4">No pudimos mostrar esta pantalla. Probá de nuevo en un momento.</p>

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
