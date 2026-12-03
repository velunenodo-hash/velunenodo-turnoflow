"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { GalleryItem } from "../../data/businesses";

/** Desliza a la foto de al lado dentro de un carril (lo usan las flechas y el teclado). */
export function stepPhotos(track: HTMLElement, step: number) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const index = Math.round(track.scrollLeft / track.clientWidth) + step;
  track.scrollTo({ left: index * track.clientWidth, behavior: still ? "instant" : "smooth" });
}

/** Una pieza de Explorar. Hoy solo hay fotos; el video entra acá sin cambiar la pantalla. */
type Piece = { kind: "photo" | "video"; src: string; alt: string };

function ExplorePiece({ kind, src, alt }: Piece) {
  if (kind === "video") return null; // todavía no hay videos
  return <Image src={src} alt={alt} fill loading="eager" sizes="(max-width: 767px) 100vw, 480px" className="object-cover motion-safe:animate-[ui-fade_0.35s_ease-out]" />;
}

type ExplorePhotosProps = {
  items: GalleryItem[];
  businessName: string;
  /** El negocio está en pantalla o al lado: recién ahí se piden sus fotos */
  near: boolean;
};

// Fotos de un negocio en Explorar, a pantalla completa: se deslizan de costado (scroll-snap). Solo se carga la actual
// y la siguiente.
export default function ExplorePhotos({ items, businessName, near }: ExplorePhotosProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [seen, setSeen] = useState(0);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    setCurrent(index);
    setSeen((value) => Math.max(value, index));
  };

  const arrow = (step: number, label: string, symbol: string, side: string) => (
    <button
      type="button"
      aria-label={label}
      disabled={step < 0 ? current === 0 : current === items.length - 1}
      onClick={() => trackRef.current && stepPhotos(trackRef.current, step)}
      className={`absolute top-1/2 ${side} z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-xl text-white disabled:opacity-30 md:flex`}
    >
      <span aria-hidden="true">{symbol}</span>
    </button>
  );

  return (
    <div className="absolute inset-0">
      <div
        ref={trackRef}
        onScroll={onScroll}
        data-testid="explore-photos"
        role="group"
        aria-label={`Fotos de ${businessName}: deslizá de costado`}
        // Con teclado también se llega a la fila para deslizarla.
        tabIndex={items.length > 1 ? 0 : undefined}
        className="ui-carousel absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:-outline-offset-4!"
      >
        {items.map((item, index) => (
          <div key={item.image} data-testid="explore-photo" className="relative h-full w-full shrink-0 snap-center snap-always">
            {near && index <= seen + 1 && (
              <ExplorePiece kind="photo" src={item.image} alt={item.title} />
            )}
          </div>
        ))}
      </div>

      {arrow(-1, "Foto anterior", "‹", "left-2")}
      {arrow(1, "Foto siguiente", "›", "right-6")}

      <p data-testid="explore-photo-position" className="sr-only" aria-live="polite">
        Foto {current + 1} de {items.length}
      </p>
      <div aria-hidden="true" data-testid="explore-photo-dots" className="pointer-events-none absolute inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex justify-center gap-1">
        {items.map((item, index) => (
          <span key={item.image} className={`explore-dot block h-1.5 rounded-full shadow ${index === current ? "w-4" : "w-1.5 opacity-60"}`} />
        ))}
      </div>
    </div>
  );
}
