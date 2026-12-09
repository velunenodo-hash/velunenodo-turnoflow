"use client";

import { useRef, useState } from "react";
import { ExampleTag } from "../../components/ExampleNotice";
import BeforeAfter from "../../components/BeforeAfter";
import type { BeforeAfterPair } from "../../../lib/beforeAfter";

/*
  "Antes y después" en carrusel horizontal: fichas de ~85 % del ancho con un pedacito de la siguiente a la vista,
  que encajan de a una (scroll-snap) y puntitos que marcan cuál se ve. Cada ficha se compara con su propia línea.
*/
export default function WorkCarousel({ pairs, example }: { pairs: BeforeAfterPair[]; example: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  function onScroll() {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.offsetWidth + 12;
    setCurrent(Math.min(pairs.length - 1, Math.max(0, Math.round(el.scrollLeft / step))));
  }

  function goTo(index: number) {
    const el = track.current;
    const item = el?.children[index] as HTMLElement | undefined;
    if (el && item) el.scrollTo({ left: item.offsetLeft - el.offsetLeft, behavior: "smooth" });
  }

  return (
    <div data-testid="before-after-carousel">
      <h3 className="ui-serif-title mb-2 text-xl">Antes y después</h3>
      <ul
        ref={track}
        onScroll={onScroll}
        className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scroll-padding-inline:1.25rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pairs.map((pair) => (
          <li key={pair.id} data-testid="before-after-slide" className={`shrink-0 snap-center ${pairs.length > 1 ? "w-[85%] md:w-[70%]" : "w-full"}`}>
            {example && <ExampleTag className="mb-1" />}
            <BeforeAfter pair={pair} ficha />
          </li>
        ))}
      </ul>
      {pairs.length > 1 && (
        <div className="flex justify-center">
          {pairs.map((pair, index) => (
            <button
              key={pair.id}
              type="button"
              aria-label={`Ver antes y después ${index + 1} de ${pairs.length}`}
              aria-current={current === index}
              onClick={() => goTo(index)}
              className="flex h-11 w-11 items-center justify-center"
            >
              <span className={`h-2 rounded-full transition-all ${current === index ? "w-5 bg-[var(--ui-accent)]" : "w-2 bg-[var(--ui-border)]"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
