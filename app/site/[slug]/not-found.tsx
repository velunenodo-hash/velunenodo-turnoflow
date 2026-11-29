import Link from "next/link";

export default function BusinessNotFound() {
  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-16 text-center text-[#1f1f1f]">
      <h1 className="text-3xl font-bold">Negocio no encontrado</h1>

      <p className="mt-3 text-[#6d6d6d]">
        No encontramos un negocio con esa dirección.
      </p>

      <Link
        href="/"
        className="mt-6 inline-block rounded-xl bg-[#1f1f1f] px-6 py-3 font-semibold text-white"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
