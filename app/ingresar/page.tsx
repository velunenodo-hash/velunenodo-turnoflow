import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-6 text-[#1f1f1f]">
      <section className="mx-auto max-w-xl">
        <Link href="/" className="text-sm font-semibold">
          ← Volver al inicio
        </Link>

        <div className="mt-10 rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
          <p className="rounded-full bg-[#f0e7da] px-3 py-1 text-xs font-semibold inline-block">
            Modo demo
          </p>

          <h1 className="mt-4 text-3xl font-bold">Ingreso para negocios</h1>

          <p className="mt-3 text-[#6d6d6d]">
            Acá cada negocio va a entrar a su panel para ver y editar sus
            turnos, servicios y estadísticas. El ingreso con usuario y clave
            todavía no está listo.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 block rounded-2xl bg-[#1f1f1f] px-6 py-4 text-center font-semibold text-white"
          >
            Ver el panel de ejemplo (Glow Esthetic)
          </Link>

          <p className="mt-4 text-sm text-[#6d6d6d]">
            Los paneles de los demás negocios de ejemplo llegan pronto.
          </p>
        </div>
      </section>
    </main>
  );
}
