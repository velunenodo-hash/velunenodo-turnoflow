import Link from "next/link";
import type { ReactNode } from "react";

// Dibujo simple de cada aviso: un calendario con una lupa (no existe) o con un signo (algo falló).
function Drawing({ kind }: { kind: "missing" | "broken" }) {
  return (
    <svg
      data-testid="status-drawing"
      aria-hidden="true"
      viewBox="0 0 120 96"
      fill="none"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mx-auto mb-5 h-24 w-32 text-[var(--ui-accent)]"
    >
      <rect x="14" y="14" width="74" height="68" rx="12" stroke="currentColor" />
      <path d="M14 34h74M32 8v14M70 8v14" stroke="currentColor" />
      <circle cx="82" cy="64" r="20" fill="var(--ui-bg, #0a0a16)" stroke="#f472a0" />
      {kind === "missing" ? (
        <path d="m96 78 12 12M77 58c1-6 11-6 11 0 0 4-6 4-6 8M82 73v.5" stroke="#f472a0" />
      ) : (
        <path d="M82 54v12M82 74v.5" stroke="#f472a0" />
      )}
    </svg>
  );
}

type Props = {
  kind: "missing" | "broken";
  eyebrow: string;
  title: string;
  message: string;
  /** El botón principal, cuando no es un link (Reintentar). */
  action?: ReactNode;
};

// Pantalla común de "no existe" y "algo falló": siempre con salida al inicio y a Explorar.
export default function StatusScreen({ kind, eyebrow, title, message, action }: Props) {
  return (
    <main className="theme-dark relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-5 py-16">
      <div className="ui-glow" />

      <div role={kind === "broken" ? "alert" : undefined} className="ui-card-glass relative w-full max-w-md p-8 text-center">
        <Drawing kind={kind} />
        <p className="ui-eyebrow">{eyebrow}</p>

        <h1 className="ui-section-title mt-3">{title}</h1>

        <p className="ui-lead mt-4">{message}</p>

        <div className="mt-8 flex flex-col gap-3">
          {action}
          <Link href="/" className={`ui-btn w-full ${action ? "ui-btn-outline" : "ui-btn-primary"}`}>
            Volver al inicio
          </Link>
          <Link href="/explorar" className="ui-btn ui-btn-outline w-full">
            Explorar negocios
          </Link>
        </div>
      </div>
    </main>
  );
}
