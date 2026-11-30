import Link from "next/link";

export default function BusinessNotFound() {
  return (
    <main className="min-h-screen px-5 py-16 text-center">
      <h1 className="ui-serif-title text-3xl">Negocio no encontrado</h1>

      <p className="mt-3 text-[var(--ui-muted)]">
        No encontramos un negocio con esa dirección.
      </p>

      <Link
        href="/"
        className="ui-btn ui-btn-primary mt-6"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
