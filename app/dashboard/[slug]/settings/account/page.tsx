import { getBusinessBySlug } from "../../../../../data/businesses";
import SettingsShell from "../SettingsShell";
import ChangePasswordForm from "./ChangePasswordForm";

export default async function AccountPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = getBusinessBySlug(slug);

  return (
    <SettingsShell
      slug={slug}
      backHref={`/dashboard/${slug}/settings`}
      backLabel="Volver a Configuración"
      eyebrow={site?.name}
      title="Cambiar clave"
      subtitle="Escribí tu clave actual y elegí una nueva para ingresar a tu panel."
      narrow
    >
      <ChangePasswordForm />
    </SettingsShell>
  );
}
