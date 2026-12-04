"use client";

/* eslint-disable @next/next/no-img-element -- fotos ya achicadas al subirlas */
import { useRef, useState, type PointerEvent } from "react";
import type { BeforeAfterPair } from "../../lib/beforeAfter";

// Dos fotos superpuestas y una línea que se arrastra con el dedo; abajo, el mismo control para teclado.
export default function BeforeAfter({ pair }: { pair: BeforeAfterPair }) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);

  const follow = (event: PointerEvent) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box?.width) return;
    setPosition(Math.round(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100))));
  };
  const tag = "pointer-events-none absolute top-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white";

  return (
    <figure data-testid="before-after" className="m-0">
      <div
        ref={frame}
        // De costado manda la línea; para arriba y abajo la página sigue deslizándose.
        className="relative aspect-[4/5] touch-pan-y select-none overflow-hidden rounded-2xl bg-black/20"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && follow(event)}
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
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow" style={{ left: `${position}%` }}>
          <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white font-bold text-black shadow">↔</span>
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label={`Comparar antes y después: ${pair.title}`}
        className="mt-1 h-11 w-full"
      />
      <figcaption className="text-sm font-semibold [overflow-wrap:anywhere]">{pair.title}</figcaption>
    </figure>
  );
}
