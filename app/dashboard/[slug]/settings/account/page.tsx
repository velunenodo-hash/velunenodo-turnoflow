import Link from "next/link";
import { getBusinessBySlug } from "../../../../../data/businesses";
import ChangePasswordForm from "./ChangePasswordForm";

export default async function AccountPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = getBusinessBySlug(slug);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-md">
        <Link href={`/dashboard/${slug}/settings`} className="text-sm text-emerald-300">
          ← Volver a Configuración
        </Link>

        <div className="mt-6">
          <p className="text-sm text-emerald-300">{site?.name}</p>
          <h1 className="mt-2 text-3xl font-bold">Cambiar clave</h1>
          <p className="mt-2 text-slate-400">
            Escribí tu clave actual y elegí una nueva para ingresar a tu panel.
          </p>
        </div>

        <ChangePasswordForm />
      </section>
    </main>
  );
}
