"use client";

/* eslint-disable @next/next/no-img-element -- fotos ya achicadas al subirlas */
import { useRef, useState, type PointerEvent } from "react";
import type { BeforeAfterPair } from "../../lib/beforeAfter";

// Dos fotos superpuestas y una línea que se arrastra con el dedo; abajo, el mismo control para teclado.
// Con `ficha` (carrusel del sitio del negocio): alto fijo y bajo, y solo la línea (zona de 44 px) captura el
// arrastre; deslizar en cualquier otro lugar mueve el carrusel. La línea es un control con flechas del teclado.
export default function BeforeAfter({ pair, ficha = false }: { pair: BeforeAfterPair; ficha?: boolean }) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);

  const follow = (event: PointerEvent) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box?.width) return;
    setPosition(Math.round(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100))));
  };
  const label = `Comparar antes y después: ${pair.title}`;
  const tag = "pointer-events-none absolute top-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white";

  return (
    <figure data-testid="before-after" className="m-0">
      <div
        ref={frame}
        // De costado manda la línea; para arriba y abajo la página sigue deslizándose.
        className={`relative select-none overflow-hidden rounded-2xl bg-black/20 ${ficha ? "h-60" : "aspect-[4/5] touch-pan-y"}`}
        onPointerDown={
          ficha
            ? undefined
            : (event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                follow(event);
              }
        }
        onPointerMove={ficha ? undefined : (event) => event.currentTarget.hasPointerCapture(event.pointerId) && follow(event)}
      >
        <img src={pair.after} alt={`Después: ${pair.title}`} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        <img
          src={pair.before}
          alt={`Antes: ${pair.title}`}
          draggable={false}
          data-testid="before-photo"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        />
        <span aria-hidden="true" className={`${tag} left-2`}>Antes</span>
        <span aria-hidden="true" className={`${tag} right-2`}>Después</span>
        {ficha ? (
          <div
            role="slider"
            tabIndex={0}
            data-testid="before-after-handle"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={position}
            className="absolute inset-y-0 flex w-11 -translate-x-1/2 touch-none justify-center focus-visible:outline-2 focus-visible:outline-white"
            style={{ left: `${position}%` }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              follow(event);
            }}
            onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && follow(event)}
            onKeyDown={(event) => {
              const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
              if (step === undefined && event.key !== "Home" && event.key !== "End") return;
              event.preventDefault();
              setPosition(event.key === "Home" ? 0 : event.key === "End" ? 100 : Math.min(100, Math.max(0, position + (step ?? 0))));
            }}
          >
            <span aria-hidden="true" className="h-full w-0.5 bg-white shadow" />
            <span aria-hidden="true" className="absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white font-bold text-black shadow">↔</span>
          </div>
        ) : (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow" style={{ left: `${position}%` }}>
            <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white font-bold text-black shadow">↔</span>
          </span>
        )}
      </div>
      {!ficha && <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label={label}
        className="mt-1 h-11 w-full"
      />}
      <figcaption className="text-sm font-semibold [overflow-wrap:anywhere]">{pair.title}</figcaption>
    </figure>
  );
}
