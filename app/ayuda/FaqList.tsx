"use client";

import { useState } from "react";
import { FAQ_SECTIONS } from "./faq";

// Sin distinguir mayúsculas ni acentos: "sena" encuentra "seña" y "telefono", "teléfono".
const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// Cada pregunta es un <details>: se abre con teclado y los lectores de pantalla lo anuncian solos.
export default function FaqList() {
  const [query, setQuery] = useState("");
  const words = plain(query).split(/\s+/).filter(Boolean);
  const sections = FAQ_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      const text = plain(`${item.question} ${item.answer}`);
      return words.every((word) => text.includes(word));
    }),
  })).filter((section) => section.items.length > 0);
  const total = sections.reduce((sum, section) => sum + section.items.length, 0);

  return (
    <>
      <label htmlFor="faq-search" className="mt-8 block font-semibold">
        Buscar en las preguntas
      </label>
      <input
        id="faq-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Por ejemplo: cancelar"
        className="ui-field mt-2 w-full"
      />
      <p role="status" className="mt-2 text-sm text-[var(--ui-muted)]">
        {words.length === 0 ? "" : total === 0 ? "No encontramos nada con esas palabras." : total === 1 ? "1 pregunta encontrada." : `${total} preguntas encontradas.`}
      </p>

      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`faq-${section.id}`} className="mt-8">
          <h2 id={`faq-${section.id}`} className="text-2xl font-bold">
            {section.title}
          </h2>
          <div className="mt-3 grid gap-3">
            {section.items.map((item) => (
              <details key={item.question} className="ui-card px-5">
                <summary className="min-h-11 cursor-pointer py-3 font-semibold">{item.question}</summary>
                <p className="pb-4 leading-7 text-[var(--ui-muted)]">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
