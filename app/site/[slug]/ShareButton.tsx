"use client";

import { useEffect, useState } from "react";
import { businessShareText, businessShareUrl, businessWhatsAppShare } from "../../../lib/share";

type ShareButtonProps = { slug: string; businessName: string };

/*
  "Compartir": si el celular o el navegador sabe compartir (navigator.share) abre su ventana; si no,
  copia el link y ofrece mandarlo por WhatsApp. Cancelar la ventana de compartir no es un error.
*/
export default function ShareButton({ slug, businessName }: ShareButtonProps) {
  const [notice, setNotice] = useState<{ text: string; whatsapp?: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function share() {
    const url = businessShareUrl(window.location.origin, slug);
    const text = businessShareText(businessName);

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: businessName, text, url });
        return;
      } catch (error) {
        // La persona cerró la ventana: no pasa nada. Cualquier otra falla sigue con copiar el link.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const whatsapp = businessWhatsAppShare(businessName, url);

    try {
      await navigator.clipboard.writeText(url);
      setNotice({ text: "Link copiado", whatsapp });
    } catch {
      setNotice({ text: `No se pudo copiar. El link es ${url}`, whatsapp });
    }
  }

  return (
    <div className="relative">
      <button type="button" onClick={share} className="ui-btn ui-btn-outline ui-btn-sm">
        Compartir
      </button>

      {notice && (
        <div data-testid="share-notice" role="status" className="ui-card ui-appear absolute right-0 top-full z-20 mt-2 w-64 p-3 text-sm">
          <p className="font-semibold">{notice.text}</p>

          {notice.whatsapp && (
            <a
              href={notice.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex min-h-11 items-center font-semibold text-[var(--ui-accent)] underline underline-offset-4"
            >
              Mandar por WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
}
