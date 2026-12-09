"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/*
  Botón fijo "Reservar turno" para el celular. Aparece cuando el botón principal de arriba sale de la
  vista y se esconde mientras se ve (así no hay dos botones iguales a la vez). Respeta el área segura
  del teléfono. Sin JavaScript queda visible: reservar siempre está a mano.
*/
export default function BookBar({ slug, anchorId }: { slug: string; anchorId?: string }) {
  const [anchorVisible, setAnchorVisible] = useState(false);

  useEffect(() => {
    // Sin botón de arriba para vigilar, la barra queda siempre a la vista.
    const anchor = anchorId ? document.getElementById(anchorId) : null;
    if (!anchor || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setAnchorVisible(entry.isIntersecting));
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [anchorId]);

  return (
    <div
      data-testid="book-bar"
      data-hidden={anchorVisible}
      // Escondida: fuera de pantalla, sin foco y sin lector de pantalla
      inert={anchorVisible}
      className={`fixed inset-x-0 bottom-[var(--site-nav,0px)] z-20 border-t border-[var(--ui-border)] bg-white/95 px-5 py-3 backdrop-blur transition-transform duration-200 motion-reduce:transition-none md:hidden ${
        anchorVisible ? "translate-y-full" : "translate-y-0"
      }`}
    >
      <Link href={`/site/${slug}/services`} className="ui-btn ui-btn-primary w-full">
        Reservar turno
      </Link>
    </div>
  );
}
