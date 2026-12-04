"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import type { BeforeAfterPair } from "../../lib/beforeAfter";
import BeforeAfter from "./BeforeAfter";

// Los trabajos de un negocio sin salir del Explorar.
export default function BeforeAfterViewer({ businessName, pairs, onClose }: { businessName: string; pairs: BeforeAfterPair[]; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    // Un cuadro después: recién ahí lo de atrás deja de estar trabado (inert).
    return () => void requestAnimationFrame(() => previous?.focus());
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    // Escape cierra solo esto, no todo el Explorar.
    if (event.key !== "Escape" && event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.stopPropagation();
    if (event.key === "Escape") onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Antes y después de ${businessName}`}
      data-testid="before-after-viewer"
      // Al tocar la foto el foco queda acá, así Escape sigue funcionando.
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="absolute inset-0 z-30 overflow-y-auto bg-black/95 px-4 pb-8 pt-[calc(0.5rem+env(safe-area-inset-top))]"
    >
      <div className="mx-auto max-w-[360px]">
        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="text-lg font-bold">Antes y después</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="flex min-h-11 items-center rounded-full bg-white/15 px-4 text-sm font-semibold">
            Cerrar
          </button>
        </div>
        <div className="grid gap-6">
          {pairs.map((pair) => (
            <BeforeAfter key={pair.id} pair={pair} />
          ))}
        </div>
      </div>
    </div>
  );
}
