import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import ThemeToggle from "../../components/ThemeToggle";
import { getSiteBusiness } from "../../../lib/siteBusiness";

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
  const accent = (await getSiteBusiness(slug))?.accent;

  const colors = accent
    ? ({
        "--biz-accent": accent.main,
        "--biz-accent-to": accent.to,
        "--biz-accent-soft": accent.soft,
      } as CSSProperties)
    : undefined;

  return (
    <div data-testid="business-theme" className="theme-light flex flex-1 flex-col bg-[var(--biz-bg)] text-[var(--biz-text)]" style={colors}>
      <ThemeToggle />
      {children}
    </div>
  );
}
