import Link from "next/link";
import { getBusinessBySlug } from "../../../../data/businesses";
import PanelCardLink from "./PanelCardLink";
import SettingsShell from "./SettingsShell";

const CARD = "panel-card block p-5 transition hover:bg-[var(--tf-tile)] sm:p-6";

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

        <div data-testid="settings-whatsapp" className="panel-card p-5 sm:p-6">
          <h2 className="panel-title">WhatsApp</h2>
          <p className="mt-2 text-[var(--ui-muted)]">Los mensajes de recordatorio, confirmación y cancelación, y el número del negocio.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PanelCardLink slug={slug} tab="more" card="message-templates" className="ui-btn ui-btn-sm ui-btn-outline">
              Editar mensajes
            </PanelCardLink>
            <PanelCardLink slug={slug} tab="business" card="edit-page-card" className="ui-btn ui-btn-sm ui-btn-outline">
              Número de WhatsApp
            </PanelCardLink>
          </div>
        </div>

        <PanelCardLink slug={slug} tab="business" card="share-card" className={CARD}>
          <h2 className="panel-title">Mi link y QR</h2>
          <p className="mt-2 text-[var(--ui-muted)]">Copiar o compartir el link de tu página y descargar el código QR.</p>
        </PanelCardLink>

        <div data-testid="settings-datos" className="panel-card p-5 sm:p-6">
          <h2 className="panel-title">Datos del negocio</h2>
          <p className="mt-2 text-[var(--ui-muted)]">Descripción, WhatsApp y dirección que ven tus clientes; el nombre y el rubro, desde el asistente.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PanelCardLink slug={slug} tab="business" card="edit-page-card" className="ui-btn ui-btn-sm ui-btn-outline">
              Editar datos
            </PanelCardLink>
            <Link href={`/dashboard/${slug}/armar`} className="ui-btn ui-btn-sm ui-btn-outline">
              Nombre y rubro
            </Link>
          </div>
        </div>
      </div>
    </SettingsShell>
  );
}
