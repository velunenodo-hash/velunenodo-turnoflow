"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "../../components/Icon";

/*
  Barra chica fija en todas las pantallas del negocio: Inicio y, si tiene número, WhatsApp.
  En el celular va pegada abajo (las barras de reservar quedan encima, ver .site-frame en globals.css);
  en pantallas grandes flota en la esquina.
*/
export default function SiteNav({ slug, whatsapp }: { slug: string; whatsapp: string | null }) {
  const home = `/site/${slug}`;
  const item = "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold hover:bg-[var(--biz-accent-soft)]";

  return (
    <nav
      aria-label="Accesos del negocio"
      data-testid="site-nav"
      className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 pb-[calc(0.25rem+env(safe-area-inset-bottom))] pt-1 text-[var(--ui-text)] print:hidden md:inset-x-auto md:bottom-4 md:right-4 md:rounded-full md:border md:p-1 md:shadow-lg"
    >
      <Link href={home} aria-current={usePathname() === home ? "page" : undefined} className={`${item} aria-[current=page]:text-[var(--ui-accent)]`}>
        <Icon name="home" className="h-5 w-5" />
        Inicio
      </Link>
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={item}>
          <Icon name="chat" className="h-5 w-5" />
          WhatsApp
        </a>
      )}
    </nav>
  );
}
