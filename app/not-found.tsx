import Link from "next/link";

// Cualquier dirección que no existe en todo el sitio.
export default function NotFound() {
  return (
    <main className="theme-dark relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16">
      <div className="ui-glow" />

      <div className="ui-card-glass relative w-full max-w-md p-8 text-center">
        <p className="ui-eyebrow">Error 404</p>

        <h1 className="ui-section-title mt-3">No encontramos esa página</h1>

        <p className="ui-lead mt-4">Puede que la dirección esté mal escrita o que la página ya no exista.</p>

        <Link href="/" className="ui-btn ui-btn-primary mt-8 w-full">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
