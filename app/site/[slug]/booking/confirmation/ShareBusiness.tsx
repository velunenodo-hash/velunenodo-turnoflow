"use client";

import { useState, useSyncExternalStore } from "react";
import { businessShareText, businessShareUrl, businessWhatsAppShare } from "../../../../../lib/share";

const noSubscribe = () => () => {};

// Después de reservar: recomendar el negocio. Solo viaja el link del negocio, nunca el turno.
export default function ShareBusiness({ slug, businessName }: { slug: string; businessName: string }) {
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => false);
  const [notice, setNotice] = useState("");
  const url = businessShareUrl(origin, slug);

  async function share() {
    try {
      await navigator.share({ title: businessName, text: businessShareText(businessName), url });
    } catch (error) {
      // Cerrar la ventana no es un error.
      if (!(error instanceof DOMException && error.name === "AbortError")) await copy();
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copiado");
    } catch {
      setNotice(`No se pudo copiar. El link es ${url}`);
    }
  }

  return (
    <div data-testid="share-business" className="mt-6 text-center">
      <p className="text-sm font-semibold">Recomendá {businessName}</p>

      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {canShare && (
          <button type="button" onClick={share} className="ui-btn ui-btn-outline ui-btn-sm bg-white">
            Compartir
          </button>
        )}
        <button type="button" onClick={copy} className="ui-btn ui-btn-outline ui-btn-sm bg-white">
          Copiar link
        </button>
        <a
          href={businessWhatsAppShare(businessName, url)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Mandar el link por WhatsApp"
          className="ui-btn ui-btn-outline ui-btn-sm bg-white"
        >
          WhatsApp
        </a>
      </div>

      {notice && (
        <p role="status" className="ui-appear mt-2 break-all text-sm text-[var(--ui-muted)]">
          {notice}
        </p>
      )}
    </div>
  );
}
