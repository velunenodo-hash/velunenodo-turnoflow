import Link from "next/link";
import BusinessDirectory from "./components/BusinessDirectory";
import { businesses } from "../data/businesses";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#1f1f1f]">
      <section className="mx-auto max-w-6xl px-5 py-6 md:px-10">
        <header className="flex items-center justify-between">
          <p className="text-sm font-semibold tracking-tight">Velune Nodo</p>

          <Link
            href="/ingresar"
            className="rounded-full bg-[#1f1f1f] px-5 py-3 text-sm font-semibold text-white"
          >
            Soy un negocio
          </Link>
        </header>

        <div className="py-10 md:py-14">
          <p className="text-sm uppercase tracking-[0.25em] text-[#867b6d]">
            Cuidado personal
          </p>

          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
            Encontrá tu lugar y reservá tu turno online
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-[#6d6d6d] md:text-lg">
            Estética, masajes, manicura, depilación y más. Elegí un negocio,
            mirá sus servicios y reservá sin esperar respuesta por WhatsApp.
          </p>
        </div>
      </section>

      <BusinessDirectory businesses={businesses} />

      <footer className="mx-auto max-w-6xl px-5 py-12 md:px-10">
        <div className="rounded-[2rem] bg-[#1f1f1f] p-6 text-white md:p-8">
          <p className="text-sm uppercase tracking-[0.25em] text-[#d9cfc1]">
            Para negocios
          </p>

          <h2 className="mt-3 text-3xl font-bold">
            ¿Tenés un negocio? Organizá tus turnos con TurnoFlow
          </h2>

          <Link
            href="/negocios"
            className="mt-6 inline-block rounded-2xl bg-white px-6 py-3 font-semibold text-[#1f1f1f]"
          >
            Conocer TurnoFlow
          </Link>
        </div>
      </footer>
    </main>
  );
}
