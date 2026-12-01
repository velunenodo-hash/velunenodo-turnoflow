import Link from "next/link";
import { getBusinessBySlug } from "../../../../data/businesses";

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = getBusinessBySlug(slug);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-5xl">
        <Link href={`/dashboard/${slug}`} className="text-sm text-emerald-300">
          ← Volver al dashboard
        </Link>

        <div className="mt-6">
          <p className="text-sm text-emerald-300">{site?.name}</p>

          <h1 className="mt-2 text-3xl font-bold">
            Configuración del negocio
          </h1>

          <p className="mt-2 text-slate-400">
            Administrá servicios, personal, horarios y datos generales.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Link
            href={`/dashboard/${slug}/settings/services`}
            className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
          >
            <h2 className="text-xl font-semibold">Servicios</h2>

            <p className="mt-2 text-slate-400">
              Editar precios, duración y servicios disponibles.
            </p>
          </Link>

          <Link
            href={`/dashboard/${slug}/settings/staff`}
            className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
          >
            <h2 className="text-xl font-semibold">Personal</h2>

            <p className="mt-2 text-slate-400">
              Administrar empleados, horarios y servicios que realizan.
            </p>
          </Link>

          <Link
            href={`/dashboard/${slug}/settings/account`}
            className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
          >
            <h2 className="text-xl font-semibold">Mi cuenta</h2>

            <p className="mt-2 text-slate-400">
              Cambiar tu clave de ingreso.
            </p>
          </Link>

          <div className="rounded-2xl border border-dashed border-slate-600 bg-slate-900 p-6">
            <h2 className="text-xl font-semibold">WhatsApp <span className="ml-1 text-sm font-normal text-slate-300">(próximamente)</span></h2>

            <p className="mt-2 text-slate-400">
              Configuración futura para mensajes y confirmaciones.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-slate-600 bg-slate-900 p-6">
            <h2 className="text-xl font-semibold">Datos del negocio <span className="ml-1 text-sm font-normal text-slate-300">(próximamente)</span></h2>

            <p className="mt-2 text-slate-400">
              Nombre, teléfono, dirección y datos visibles para clientes.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}