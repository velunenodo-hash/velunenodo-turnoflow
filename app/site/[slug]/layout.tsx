import type { CSSProperties, ReactNode } from "react";
import { getBusinessBySlug } from "../../../data/businesses";

type BusinessLayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

// Todo el sitio de un negocio (inicio, servicios y reserva) usa su color propio.
export default async function BusinessLayout({ children, params }: BusinessLayoutProps) {
  const { slug } = await params;
  const accent = getBusinessBySlug(slug)?.accent;

  const colors = accent
    ? ({
        "--biz-accent": accent.main,
        "--biz-accent-to": accent.to,
        "--biz-accent-soft": accent.soft,
      } as CSSProperties)
    : undefined;

  return (
    <div data-testid="business-theme" className="theme-light flex flex-1 flex-col" style={colors}>
      {children}
    </div>
  );
}
