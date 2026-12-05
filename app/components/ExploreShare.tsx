"use client";

import { useEffect, useRef, useState } from "react";
import type { Business } from "../../data/businesses";

type ExploreShareProps = { business: Business; className: string };

const option = "flex min-h-11 w-full items-center justify-center rounded-full border border-white/40 px-4 text-sm font-semibold";

/*
  Compartir el negocio que se está viendo. El link abre el Explorar justo ahí. Usa la hoja de compartir
  del celular; sin ella, ofrece WhatsApp con el mensaje armado y "Copiar enlace" (con aviso).
*/
export default function ExploreShare({ business, className }: ExploreShareProps) {
  // Para qué negocio está abierto el menú (al pasar a otro se cierra solo).
  const [menu, setMenu] = useState<{ slug: string; url: string } | null>(null);
  const [notice, setNotice] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const open = menu?.slug === business.slug ? menu : null;
  const message = `Mirá este lugar: ${business.name}, ${business.rubro.toLowerCase()} en ${business.zona ?? business.city}`;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function share() {
    const url = `${window.location.origin}/explorar/${business.slug}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: business.name, text: message, url });
        return;
      } catch (error) {
        // Cerrar la hoja no es un error; cualquier otra falla sigue con las opciones propias.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    setNotice("");
    setMenu(open ? null : { slug: business.slug, url });
  }

  async function copy(url: string) {
    setMenu(null);
    buttonRef.current?.focus();
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copiado");
    } catch {
      setNotice(`No se pudo copiar. El link es ${url}`);
    }
  }

  return (
    <>
      <button ref={buttonRef} type="button" data-testid="explore-share" aria-label={`Compartir ${business.name}`} aria-expanded={Boolean(open)} onClick={share} className={className}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <path d="M12 15V3m0 0L8 7m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
      </button>
      {open && (
        <div
          role="group"
          aria-label="Opciones para compartir"
          data-testid="explore-share-menu"
          onKeyDown={(event) => {
            // Escape cierra solo estas opciones, no todo el Explorar.
            if (event.key !== "Escape") return;
            event.stopPropagation();
            setMenu(null);
            buttonRef.current?.focus();
          }}
          className="absolute inset-x-3 bottom-full mb-3 flex flex-col gap-2 rounded-2xl bg-black/90 p-3"
        >
          <p className="break-words text-sm">{message}</p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${message} ${open.url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenu(null)}
            className={option}
          >
            Compartir por WhatsApp
          </a>
          <button type="button" onClick={() => copy(open.url)} className={option}>
            Copiar enlace
          </button>
        </div>
      )}
      <p
        role="status"
        data-testid="explore-share-notice"
        className={notice ? "absolute inset-x-3 bottom-full mb-6 break-words rounded-2xl bg-black/90 px-4 py-3 text-center text-sm font-semibold" : "sr-only"}
      >
        {notice}
      </p>
    </>
  );
}
