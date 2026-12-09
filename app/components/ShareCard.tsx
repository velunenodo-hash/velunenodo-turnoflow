"use client";

import { useState, useSyncExternalStore } from "react";
import QrPoster from "./QrPoster";

const noSubscribe = () => () => {};

// El link público del negocio y textos listos para pegar en Instagram o mandar por WhatsApp.
export default function ShareCard({
  slug,
  businessName,
  siteOrigin,
  onShared,
}: {
  slug: string;
  businessName: string;
  /** Dirección principal publicada; sin ella se usa la dirección desde la que se abrió el panel. */
  siteOrigin?: string;
  onShared: () => void;
}) {
  const origin = useSyncExternalStore(noSubscribe, () => siteOrigin ?? window.location.origin, () => siteOrigin ?? "");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const link = `${origin}/site/${slug}`;

  const texts = [
    {
      id: "instagram",
      title: "Para la bio de Instagram",
      text: `Reservá tu turno online en ${businessName}: ${link}`,
    },
    {
      id: "whatsapp",
      title: "Para mandar por WhatsApp",
      text: `¡Hola! Ya podés reservar tu turno en ${businessName} desde acá: elegís el servicio, con quién y a qué hora. ${link}`,
    },
  ];

  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice({ ok: true, text: done });
      onShared();
    } catch {
      setNotice({ ok: false, text: "No se pudo copiar. Mantené apretado el texto para seleccionarlo y copiarlo." });
    }
  }

  // "Compartir": el menú del teléfono (WhatsApp, Instagram, mensajes...); sin él, copia el link.
  async function share() {
    if (typeof navigator.share !== "function") return copy(link, "Link copiado.");
    try {
      await navigator.share({ title: businessName, text: `Reservá tu turno online en ${businessName}`, url: link });
      onShared();
    } catch (error) {
      // Cerrar el menú sin elegir no es un error
      if (!(error instanceof DOMException && error.name === "AbortError")) await copy(link, "Link copiado.");
    }
  }

  return (
    <section data-testid="share-card" className="panel-card p-4 sm:p-6">
      <h2 id="share-title" tabIndex={-1} className="panel-title">
        Compartir mi página
      </h2>

      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Poné este link en tus redes para que tus clientes reserven solos.
      </p>

      <div className="theme-panel mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <p data-testid="share-link" className="panel-item min-w-0 flex-1 select-all break-all px-4 py-3 text-sm font-semibold">
          {link}
        </p>

        <button
          type="button"
          onClick={() => copy(link, "Link copiado.")}
          className="ui-btn ui-btn-sm ui-btn-primary"
        >
          Copiar link
        </button>

        <button type="button" onClick={share} className="ui-btn ui-btn-sm ui-btn-outline">
          Compartir
        </button>
      </div>

      <div className="panel-fill mt-4">
        {texts.map((item) => (
          <div key={item.id} data-testid={`share-${item.id}`} className="panel-item flex flex-col gap-3 p-4">
            <h3 className="font-semibold">{item.title}</h3>

            <p className="select-all break-words text-sm text-[var(--ui-muted)]">{item.text}</p>

            <div className="theme-panel mt-auto flex flex-col gap-2">
              <button
                type="button"
                onClick={() => copy(item.text, "Texto copiado.")}
                aria-label={`Copiar texto ${item.title.toLowerCase()}`}
                className="ui-btn ui-btn-sm ui-btn-outline"
              >
                Copiar texto
              </button>

              {item.id === "whatsapp" && (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(item.text)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onShared}
                  className="ui-btn ui-btn-sm ui-btn-outline"
                >
                  Compartir por WhatsApp
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <QrPoster slug={slug} businessName={businessName} link={link} />

      {notice && (
        <p
          role="status"
          data-testid="share-notice"
          className={`ui-appear mt-3 text-sm font-semibold ${notice.ok ? "text-emerald-300" : "text-amber-300"}`}
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}
