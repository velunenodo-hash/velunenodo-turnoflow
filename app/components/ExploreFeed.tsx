"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { getAllServices, type Business } from "../../data/businesses";
import { formatPrice } from "../../lib/format";
import { buildWhatsAppLink } from "../../lib/whatsapp";
import { rubroIcon } from "./BusinessCard";
import DirectionsLink from "./DirectionsLink";
import ExploreMusic from "./ExploreMusic";
import ExplorePhotos, { stepPhotos } from "./ExplorePhotos";
import { EXAMPLE_NO_WHATSAPP, ExampleTag } from "./ExampleNotice";
import Icon from "./Icon";

type ExploreFeedProps = {
  /** Los negocios que se ven en la portada con los filtros activos, en ese orden */
  businesses: Business[];
  onClose: () => void;
};

const FOCUSABLE = "a[href], button:not([disabled])";

/*
  Modo "Explorar": una tarjeta grande por pantalla, que se desliza hacia arriba o abajo (scroll-snap,
  solo CSS) y, dentro de cada una, sus fotos se deslizan de costado. Se cierra con el botón o con
  Escape. Con "reducir movimiento", las flechas pasan de foto sin animación.
*/
export default function ExploreFeed({ businesses, onClose }: ExploreFeedProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(0);

  // Al abrir: el foco va al botón de cerrar, la página de atrás no se mueve, y al cerrar todo vuelve.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  // La tarjeta que ocupa casi toda la pantalla es la actual.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root: feed, threshold: 0.6 },
    );
    for (const slide of feed.children) observer.observe(slide);

    return () => observer.disconnect();
  }, [businesses]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }

    // Flechas de costado: fotos del negocio que se está viendo.
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const track = feedRef.current?.children[active]?.querySelector<HTMLElement>("[data-testid=explore-photos]");
      if (track) {
        event.preventDefault();
        stepPhotos(track, event.key === "ArrowRight" ? 1 : -1);
      }
      return;
    }

    // Tab no se escapa a la portada que quedó atrás.
    if (event.key === "Tab") {
      const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Explorar negocios"
      data-testid="explore"
      onKeyDown={handleKeyDown}
      className="theme-dark fixed inset-0 z-50 bg-[var(--ui-bg)] text-[var(--ui-text)]"
    >
      {/* Arriba, siempre a la vista: cuántos hay y cómo salir */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <p
          role="status"
          data-testid="explore-position"
          className="pointer-events-auto rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white"
        >
          {active + 1} de {businesses.length}
        </p>

        <div className="flex items-center gap-2">
          <ExploreMusic businessTrack={businesses[active]?.music} />
          <button
            ref={closeRef}
          type="button"
          onClick={onClose}
          className="pointer-events-auto flex min-h-11 items-center rounded-full bg-black/60 px-5 text-sm font-semibold text-white"
        >
            Cerrar
          </button>
        </div>
      </div>

      {/* Puntos de posición (decorativos: el número de arriba ya lo dice) */}
      <div aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2">
        {businesses.map((business, index) => (
          <span
            key={business.slug}
            className={`block w-2 rounded-full bg-white ${index === active ? "h-5 opacity-100" : "h-2 opacity-50"}`}
          />
        ))}
      </div>

      <div
        ref={feedRef}
        data-testid="explore-feed"
        tabIndex={0}
        aria-label="Negocios: deslizá hacia arriba o abajo"
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
      >
        {businesses.map((business, index) => {
          const services = getAllServices(business).slice(0, 3);
          const whatsapp = business.example ? null : buildWhatsAppLink(
            business.whatsapp ?? "",
            `Hola ${business.name}, vi su página y quiero hacer una consulta.`,
          );

          return (
            <article
              key={business.slug}
              data-index={index}
              data-testid="explore-slide"
              aria-label={business.name}
              className="relative flex h-full snap-start snap-always flex-col gap-4 overflow-hidden px-6 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-20 text-white"
              style={{ backgroundImage: `linear-gradient(160deg, ${business.accent.main}, ${business.accent.to})` }}
            >
              <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1">
                <ExplorePhotos items={business.gallery} businessName={business.name} near={Math.abs(index - active) <= 1} />
              </div>

              <div className="relative mx-auto w-full max-w-xl">
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
                  <span className="flex items-center gap-2">
                    <Icon name={rubroIcon(business.rubro)} className="h-5 w-5" />
                    {business.rubro}
                  </span>
                  <span className="flex items-center gap-2">
                    <Icon name="pin" className="h-5 w-5" />
                    {business.zona ?? business.city}
                  </span>
                  {business.example && <ExampleTag />}
                </p>

                <h2 className="mt-2 text-3xl font-bold leading-tight">{business.name}</h2>
                <p className="mt-2 text-base leading-7">{business.category}</p>

                {services.length > 0 && (
                  <ul data-testid="explore-services" className="mt-3 flex flex-col gap-1.5 text-sm [@media(max-height:700px)]:hidden">
                    {services.map((service) => (
                      <li key={service.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/30 px-4 py-2">
                        <span className="min-w-0 font-semibold">{service.name}</span>
                        <span className="shrink-0">{formatPrice(service.price)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-3 flex flex-col gap-2">
                  <Link
                    href={`/site/${business.slug}`}
                    className="ui-btn bg-white text-[#1f1f1f] hover:bg-white/90"
                  >
                    Ver y reservar
                  </Link>

                  <div className="grid grid-cols-2 gap-3">
                    <DirectionsLink business={business} className="ui-btn ui-btn-on-accent ui-btn-sm" />

                    {whatsapp ? (
                      <a
                        href={whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`WhatsApp de ${business.name}`}
                        className="ui-btn ui-btn-on-accent ui-btn-sm"
                      >
                        <Icon name="chat" className="h-4 w-4" />
                        WhatsApp
                      </a>
                    ) : business.example ? (
                      <span data-testid="example-no-whatsapp" className="self-center text-center text-xs">
                        WhatsApp: {EXAMPLE_NO_WHATSAPP.toLowerCase()}
                      </span>
                    ) : (
                      <span />
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
