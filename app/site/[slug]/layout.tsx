import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import ThemeToggle from "../../components/ThemeToggle";
import { getSiteBusiness } from "../../../lib/siteBusiness";
import { buildWhatsAppLink } from "../../../lib/whatsapp";
import { initials } from "./initials";
import SiteMenu from "./SiteMenu";
import SiteNav from "./SiteNav";

// Los cambios del dueño se ven en el sitio en menos de un minuto (la página se rearma cada 30 s).
export const revalidate = 30;

type BusinessLayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

// Google no tiene que mostrar los negocios de ejemplo como si fueran reales.
export async function generateMetadata({ params }: BusinessLayoutProps): Promise<Metadata> {
  const business = await getSiteBusiness((await params).slug);
  return business?.example ? { robots: { index: false, follow: true } } : {};
}

// Todo el sitio de un negocio (inicio, servicios y reserva) usa su color propio.
export default async function BusinessLayout({ children, params }: BusinessLayoutProps) {
  const { slug } = await params;
  const business = await getSiteBusiness(slug);
  const accent = business?.accent;
  // El número de un negocio de ejemplo es inventado: no se publica.
  const whatsapp =
    business && !business.example ? buildWhatsAppLink(business.whatsapp ?? "", `Hola ${business.name}, vi su página y quiero hacer una consulta.`) : null;

  const colors = accent
    ? ({
        "--biz-accent": accent.main,
        "--biz-accent-to": accent.to,
        "--biz-accent-soft": accent.soft,
      } as CSSProperties)
    : undefined;

  return (
    <div data-testid="business-theme" className="site-frame theme-light flex flex-1 flex-col bg-[var(--biz-bg)] text-[var(--biz-text)]" style={colors}>
      {/* En computadora, en el inicio del negocio, esta barra se sube a la fila de "← Velune Nodo" (ver globals.css). */}
      <div data-testid="site-topbar" className="ui-container flex items-center gap-3 pt-1">
        {/* El interruptor trae su propio contenedor: acá se le saca el margen para ponerlo al lado del menú. */}
        <div className="min-w-0 flex-1 [&>div]:p-0">
          <ThemeToggle />
        </div>
        {business && <SiteMenu slug={slug} name={business.name} initials={initials(business.name)} />}
      </div>
      {children}
      {business && <SiteNav slug={slug} whatsapp={whatsapp} />}
    </div>
  );
}
