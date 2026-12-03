"use client";

import { useState } from "react";
import { getBusinessBySlug } from "../../data/businesses";
import { SOCIAL_FORMATS, SOCIAL_TEMPLATES } from "../../lib/socialImages";

// "Para tus redes": imágenes listas para descargar y subir a Instagram.
export default function SocialImages({ slug }: { slug: string }) {
  const services = getBusinessBySlug(slug)?.categories.flatMap((category) => category.services) ?? [];
  const [template, setTemplate] = useState<string>("color");
  const [service, setService] = useState("");

  return (
    <section data-testid="social-images" className="panel-card p-4 sm:p-6">
      <h2 className="panel-title">Para tus redes</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Descargá una imagen con tu nombre, tu color, un servicio y el link para reservar.
      </p>

      <div className="theme-panel mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Estilo
          <select value={template} onChange={(event) => setTemplate(event.target.value)} className="ui-field mt-2">
            {Object.entries(SOCIAL_TEMPLATES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold">
          Servicio destacado
          <select value={service} onChange={(event) => setService(event.target.value)} className="ui-field mt-2">
            {services.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="theme-panel mt-3 grid gap-2 sm:grid-cols-2">
        {Object.entries(SOCIAL_FORMATS).map(([key, format]) => (
          <a
            key={key}
            href={`/api/redes/${slug}?formato=${key}&plantilla=${template}${service ? `&servicio=${service}` : ""}`}
            download
            className="ui-btn ui-btn-sm ui-btn-outline"
          >
            {format.label}
          </a>
        ))}
      </div>
    </section>
  );
}
