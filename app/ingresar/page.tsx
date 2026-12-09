import Link from "next/link";
import type { Metadata } from "next";
import SignInForm from "./SignInForm";
import ThemeToggle from "../components/ThemeToggle";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
export const metadata: Metadata = { title: `Ingreso para negocios | ${NOMBRE_PLATAFORMA}` };

type SignInPageProps = {
  searchParams: Promise<{ negocio?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { negocio } = await searchParams;

  return (
    <main className="theme-light min-h-screen bg-[var(--biz-bg)] px-5 py-6 text-[var(--biz-text)]">
      <ThemeToggle />
      <section className="mx-auto max-w-xl">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold">
          ← Volver al inicio
        </Link>

        <div className="mt-10 rounded-[var(--radius-panel)] bg-white p-6 shadow-sm md:p-8">
          <h1 className="mt-4 text-3xl font-bold">Ingreso para negocios</h1>

          <p className="mt-3 text-[var(--neutral-muted)]">
            Ingresá con tu email y tu clave para ver los turnos, servicios y equipo de tu negocio.
          </p>

          <SignInForm initialSlug={negocio} />
        </div>
      </section>
    </main>
  );
}
