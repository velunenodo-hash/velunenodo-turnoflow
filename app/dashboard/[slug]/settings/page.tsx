import Link from "next/link";
import { getBusinessBySlug } from "../../../../data/businesses";
import SettingsShell from "./SettingsShell";

const CARD = "panel-card block p-5 transition hover:bg-[var(--tf-tile)] sm:p-6";
const SOON = "panel-card border-dashed p-5 sm:p-6";

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = getBusinessBySlug(slug);

  return (
    <SettingsShell
      slug={slug}
      backHref={`/dashboard/${slug}`}
      backLabel="Volver al panel"
      eyebrow={site?.name}
      title="Configuración del negocio"
      subtitle="Administrá servicios, personal, horarios y datos generales."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Link href={`/dashboard/${slug}/settings/services`} className={CARD}>
          <h2 className="panel-title">Servicios</h2>
          <p className="mt-2 text-[var(--ui-muted)]">Editar precios, duración y servicios disponibles.</p>
        </Link>

        <Link href={`/dashboard/${slug}/settings/staff`} className={CARD}>
          <h2 className="panel-title">Personal</h2>
          <p className="mt-2 text-[var(--ui-muted)]">Administrar empleados, horarios y servicios que realizan.</p>
        </Link>

        <Link href={`/dashboard/${slug}/settings/account`} className={CARD}>
          <h2 className="panel-title">Mi cuenta</h2>
          <p className="mt-2 text-[var(--ui-muted)]">Cambiar tu clave de ingreso.</p>
        </Link>

        <div className={SOON}>
          <h2 className="panel-title">
            WhatsApp <span className="ml-1 text-sm font-normal text-[var(--ui-muted)]">(próximamente)</span>
          </h2>
          <p className="mt-2 text-[var(--ui-muted)]">Configuración futura para mensajes y confirmaciones.</p>
        </div>

        <div className={SOON}>
          <h2 className="panel-title">
            Datos del negocio <span className="ml-1 text-sm font-normal text-[var(--ui-muted)]">(próximamente)</span>
          </h2>
          <p className="mt-2 text-[var(--ui-muted)]">Nombre, teléfono, dirección y datos visibles para clientes.</p>
        </div>
      </div>
    </SettingsShell>
  );
}
