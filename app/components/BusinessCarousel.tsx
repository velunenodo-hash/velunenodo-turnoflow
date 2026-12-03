"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Business } from "../../data/businesses";
import type { Ratings } from "../../lib/ratings";
import BusinessCard from "./BusinessCard";

// Negocios destacados. En el celular es un carrusel que se desliza (el del centro, grande; los
// vecinos asoman, más chicos y apagados). Desde 768px es una grilla con las mismas tarjetas.
export default function BusinessCarousel({ businesses, ratings = {} }: { businesses: Business[]; ratings?: Ratings }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  // Hasta que el navegador no sigue el desplazamiento, todas las tarjetas se ven enteras.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    // La zona que se observa es una franja angosta al medio: la tarjeta que la toca es la activa.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
        setReady(true);
      },
      { root: track, rootMargin: "0px -49% 0px -49%" },
    );
    for (const slide of track.children) observer.observe(slide);

    return () => observer.disconnect();
  }, [businesses]);

  const goTo = (index: number) => {
    const track = trackRef.current;
    const slide = track?.children[index] as HTMLElement | undefined;
    if (!track || !slide) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
      behavior: still ? "instant" : "smooth",
    });
    setActive(index);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const track = trackRef.current;
    // En la grilla no hay nada que deslizar.
    if (!step || !track || track.scrollWidth <= track.clientWidth) return;

    event.preventDefault();
    const next = Math.min(Math.max(active + step, 0), businesses.length - 1);
    // Si el foco estaba en una tarjeta, pasa a la nueva para que no quede fuera de la vista.
    if (track.contains(document.activeElement)) {
      track.children[next]?.querySelector("a")?.focus({ preventScroll: true });
    }
    goTo(next);
  };

  return (
    <div role="region" aria-label="Negocios destacados" onKeyDown={handleKeyDown}>
      <ul
        ref={trackRef}
        data-testid="carousel-track"
        data-ready={ready || undefined}
        className="ui-carousel relative -mx-[var(--space-gutter)] flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-[12.5%] py-2 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:p-0 lg:grid-cols-3"
      >
        {businesses.map((business, index) => (
          <li
            key={business.slug}
            data-index={index}
            data-active={index === active || undefined}
            className="flex shrink-0 basis-full snap-center md:basis-auto"
          >
            <BusinessCard business={business} rating={ratings[business.slug]} featured className="ui-carousel-card w-full" />
          </li>
        ))}
      </ul>

      {businesses.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1 md:hidden">
          <button
            type="button"
            aria-label="Negocio anterior"
            disabled={active === 0}
            onClick={() => goTo(active - 1)}
            className="ui-carousel-arrow"
          >
            <span aria-hidden="true">‹</span>
          </button>

          {businesses.map((business, index) => (
            <button
              key={business.slug}
              type="button"
              aria-label={`Ver ${business.name} (${index + 1} de ${businesses.length})`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => goTo(index)}
              className="ui-carousel-dot"
            />
          ))}

          <button
            type="button"
            aria-label="Negocio siguiente"
            disabled={active === businesses.length - 1}
            onClick={() => goTo(active + 1)}
            className="ui-carousel-arrow"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}
    </div>
  );
}
