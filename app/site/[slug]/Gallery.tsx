"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import type { GalleryItem } from "../../../data/businesses";
import Heart from "../../components/Heart";
import SoftImage from "./SoftImage";
import { toggleLike, useLikes } from "../../../lib/favorites";

/*
  Galería con visor ampliado. El visor es un <dialog> modal del navegador: atrapa el foco adentro,
  cierra con Escape y devuelve el foco a la foto que se tocó. Flechas del teclado, botones y
  deslizar con el dedo para pasar de foto.
*/
export default function Gallery({ items }: { items: GalleryItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const touchStart = useRef<number | null>(null);
  const likes = useLikes();

  const open = (index: number) => {
    setCurrent(index);
    dialogRef.current?.showModal();
  };
  const go = (step: number) => setCurrent((index) => (index === null ? index : (index + step + items.length) % items.length));

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "Tab") {
      // El foco da la vuelta adentro del visor, sin salir hacia la página.
      const buttons = event.currentTarget.querySelectorAll<HTMLElement>("button");
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (!first) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (start === null) return;
    const delta = event.changedTouches[0].clientX - start;
    if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1);
  }

  const item = current === null ? null : items[current];

  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-4">
        {items.map((entry, index) => (
          <div key={entry.title} className="relative">
          <button
            type="button"
            data-testid="gallery-photo"
            aria-label={`Ampliar foto: ${entry.title}`}
            onClick={() => open(index)}
            className="relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-3xl bg-[var(--biz-accent-soft)] text-left"
          >
            <SoftImage
              src={entry.image}
              alt={entry.title}
              fill
              sizes="(max-width: 767px) 50vw, 256px"
              className="object-cover"
            />

            <span className="absolute bottom-2 left-2 right-2 w-fit rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-neutral-900 md:bottom-3 md:left-3 md:text-sm">
              {entry.title}
            </span>
          </button>

          <button
            type="button"
            data-testid="gallery-like"
            aria-pressed={likes.includes(entry.image)}
            aria-label={`Me gusta: ${entry.title}`}
            onClick={() => toggleLike(entry.image)}
            className="absolute right-2 top-2 flex h-11 min-w-11 items-center justify-center gap-1 rounded-full bg-white/95 px-2 text-sm font-semibold text-neutral-900"
          >
            <Heart filled={likes.includes(entry.image)} className="h-5 w-5" />
            {likes.includes(entry.image) && <span aria-hidden="true">1</span>}
          </button>
          </div>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-label="Visor de fotos"
        data-testid="gallery-viewer"
        onKeyDown={onKeyDown}
        onClose={() => setCurrent(null)}
        onClick={(event) => {
          // Tocar el fondo oscuro cierra
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto h-dvh max-h-none w-screen max-w-none bg-black/90 p-0 text-white backdrop:bg-black/80"
      >
        {item && (
          <div
            className="flex h-full flex-col items-center justify-center gap-3 p-3 md:p-8"
            onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
            onTouchEnd={onTouchEnd}
          >
            <div className="relative min-h-0 w-full max-w-5xl flex-1">
              <Image src={item.image} alt={item.title} fill sizes="100vw" className="object-contain" priority />
            </div>

            <p data-testid="gallery-caption" className="text-center font-semibold" aria-live="polite">
              {item.title} · {(current ?? 0) + 1} de {items.length}
            </p>

            <div className="flex items-center gap-3 pb-[env(safe-area-inset-bottom)]">
              <button type="button" onClick={() => go(-1)} className="ui-btn ui-btn-outline min-w-24 border-white/60 text-white">
                Anterior
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => dialogRef.current?.close()}
                className="ui-btn ui-btn-primary min-w-24"
              >
                Cerrar
              </button>
              <button type="button" onClick={() => go(1)} className="ui-btn ui-btn-outline min-w-24 border-white/60 text-white">
                Siguiente
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
