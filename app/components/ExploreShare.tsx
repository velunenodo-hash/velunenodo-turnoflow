"use client";

import { useEffect, useState } from "react";

type ExploreShareProps = { slug: string; businessName: string; className: string };

/*
  Compartir el negocio que se está viendo. El link abre el Explorar justo ahí. Primero el menú del
  celular; sin él, WhatsApp con el mensaje armado; si el navegador no deja abrirlo, se copia el link.
*/
export default function ExploreShare({ slug, businessName, className }: ExploreShareProps) {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function share() {
    const url = `${window.location.origin}/explorar/${slug}`;
    const text = `Mirá ${businessName} y reservá tu turno online:`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: businessName, text, url });
        return;
      } catch (error) {
        // Cerrar el menú no es un error; cualquier otra falla sigue con WhatsApp.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const tab = window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank");
    if (tab) {
      tab.opener = null;
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copiado");
    } catch {
      setNotice(`No se pudo copiar. El link es ${url}`);
    }
  }

  return (
    <>
      <button type="button" data-testid="explore-share" aria-label={`Compartir ${businessName}`} onClick={share} className={className}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <path d="M12 15V3m0 0L8 7m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
      </button>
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
