// Preguntas generales: valen para cualquier negocio porque describen cómo funciona la página.
// Nada de políticas propias de un negocio (señas, plazos, recargos) que no estén cargadas.
export default function Faq({ hasWhatsApp }: { hasWhatsApp: boolean }) {
  const questions = [
    {
      question: "¿Cómo reservo un turno?",
      answer:
        "Elegí el servicio, la persona que te va a atender, el día y el horario. Dejá tu nombre y tu teléfono y confirmá. No hace falta crear una cuenta.",
    },
    {
      question: "¿Puedo cancelar o cambiar mi turno?",
      answer: `Desde esta página no se cancela ni se cambia: ${
        hasWhatsApp ? "escribile al negocio por WhatsApp" : "comunicate con el negocio"
      } con el día y la hora de tu turno.`,
    },
    {
      question: "¿Cómo me avisan?",
      answer:
        "Tu turno queda pendiente hasta que el negocio lo confirme. Para avisarte usa el teléfono que dejaste al reservar.",
    },
  ];

  return (
    <section aria-labelledby="preguntas" data-testid="business-faq" className="ui-container ui-reveal py-10 md:py-16">
      <div className="max-w-3xl">
        <p className="ui-accent-eyebrow">Antes de venir</p>
        <h2 id="preguntas" className="ui-serif-title mt-3 text-3xl md:text-5xl">
          Preguntas frecuentes
        </h2>

        <div className="mt-8 space-y-3">
          {questions.map((item) => (
            <details key={item.question} className="ui-card group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-card)] px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="text-2xl leading-none text-[var(--ui-accent)] transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="px-5 pb-5 leading-7 text-[var(--ui-muted)]">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
