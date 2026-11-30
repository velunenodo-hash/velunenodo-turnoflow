import Link from "next/link";
import BusinessDirectory from "./components/BusinessDirectory";
import { businesses } from "../data/businesses";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#1f1f1f]">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3 md:px-10">
          <p className="text-lg font-bold tracking-tight">Velune Nodo</p>

          <Link
            href="/ingresar"
            className="shrink-0 rounded-full bg-[#1f1f1f] px-5 py-3 text-sm font-semibold text-white hover:bg-black"
          >
            Soy un negocio
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 pb-4 pt-8 md:px-10 md:pb-6 md:pt-14">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#6f6457]">
          Cuidado personal
        </p>

        <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl md:text-6xl">
          Encontrá tu lugar y reservá tu turno online
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-7 text-[#5c5c5c] md:text-lg">
          Estética, masajes, manicura, depilación y más. Elegí un negocio,
          mirá sus servicios y reservá sin esperar respuesta por WhatsApp.
        </p>
      </section>

      <BusinessDirectory businesses={businesses} />

      <footer className="mx-auto w-full max-w-6xl px-5 py-10 md:px-10 md:py-12">
        <div className="rounded-[2rem] bg-[#1f1f1f] p-6 text-white md:p-8">
          <p className="text-sm uppercase tracking-[0.25em] text-[#d9cfc1]">
            Para negocios
          </p>

          <h2 className="mt-3 text-2xl font-bold md:text-3xl">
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
