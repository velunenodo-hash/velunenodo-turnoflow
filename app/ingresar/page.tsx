import Link from "next/link";
import { businesses } from "../../data/businesses";
import SignInForm from "./SignInForm";

type SignInPageProps = {
  searchParams: Promise<{ negocio?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { negocio } = await searchParams;
  const options = businesses.map(({ slug, name, rubro }) => ({ slug, name, rubro }));
  const initialSlug = options.some((option) => option.slug === negocio) ? (negocio as string) : options[0].slug;

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-6 text-[#1f1f1f]">
      <section className="mx-auto max-w-xl">
        <Link href="/" className="text-sm font-semibold">
          ← Volver al inicio
        </Link>

        <div className="mt-10 rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
          <p className="inline-block rounded-full bg-[#f0e7da] px-3 py-1 text-xs font-semibold">Modo demo</p>

          <h1 className="mt-4 text-3xl font-bold">Ingreso para negocios</h1>

          <p className="mt-3 text-[#6d6d6d]">
            Elegí tu negocio e ingresá a su panel para ver turnos, servicios y equipo.
          </p>

          <SignInForm options={options} initialSlug={initialSlug} />
        </div>
      </section>
    </main>
  );
}
