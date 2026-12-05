"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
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
  // Con poca conexión: mientras llega, un esqueleto suave; si falla, se puede volver a intentar.
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  if (kind === "video") return null; // todavía no hay videos
  if (state === "failed") {
    return (
      <div role="alert" data-testid="explore-photo-failed" className="absolute inset-x-6 top-1/3 flex flex-col items-center gap-3 rounded-2xl bg-black/70 p-4 text-center text-sm">
        <p>No pudimos cargar esta foto. Puede ser la conexión.</p>
        <button
          type="button"
          onClick={() => {
            setState("loading");
            setAttempt(attempt + 1);
          }}
          className="ui-btn ui-btn-primary ui-btn-sm"
        >
          Reintentar
        </button>
      </div>
    );
  }
  return (
    <>
      {state === "loading" && <div aria-hidden="true" data-testid="explore-photo-skeleton" className="ui-skeleton absolute inset-0 rounded-none!" />}
      <Image
        key={attempt}
        // Si la foto ya había terminado (bien o mal) antes de que React escuchara, se mira acá.
        ref={(image) => {
          if (image?.complete) setState(image.naturalWidth ? "ready" : "failed");
        }}
        src={src}
        alt={alt}
        fill
        loading="eager"
        sizes="(max-width: 767px) 100vw, 480px"
        onLoad={() => setState("ready")}
        onError={() => setState("failed")}
        className="object-cover motion-safe:animate-[ui-fade_0.35s_ease-out]"
      />
    </>
  );
}

// "Ahorro de datos" del celular: ahí no se trae nada por adelantado.
const useSaveData = () =>
  useSyncExternalStore(
    () => () => {},
    () => Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData),
    () => false,
  );

type ExplorePhotosProps = {
  items: GalleryItem[];
  businessName: string;
  /** Dónde está respecto del negocio en pantalla: 0 es este, 1 el que sigue, -1 el anterior */
  offset: number;
};

// Fotos de un negocio en Explorar, a pantalla completa: se deslizan de costado (scroll-snap). Solo se trae por
// adelantado la pieza que sigue (la foto de al lado y la portada del negocio de abajo); lo que queda lejos se libera.
export default function ExplorePhotos({ items, businessName, offset }: ExplorePhotosProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [seen, setSeen] = useState(0);
  const saveData = useSaveData();
  const [visited, setVisited] = useState(offset === 0);
  if (offset === 0 && !visited) setVisited(true);
  // El anterior se conserva solo si ya se vio.
  const mounted = offset === 0 || (offset === 1 && !saveData) || (offset === -1 && visited);
  const last = seen + (offset === 0 && !saveData ? 1 : 0);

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
            {mounted && index <= last && (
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
