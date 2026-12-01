import type { Business } from "../../../data/businesses";
import { formatTime } from "../../../lib/format";

/*
  "Cómo llegar y horarios" y preguntas frecuentes. Solo muestra datos cargados del negocio:
  si falta uno (la dirección, por ejemplo), esa línea no aparece.
*/
export default function BusinessInfo({ business }: { business: Business }) {
  const { address, city, staff, whatsapp } = business;
  const contactWay = whatsapp ? " (en esta página tenés el botón de WhatsApp)" : "";

  const questions = [
    {
      question: "¿Cómo reservo un turno?",
      answer:
        "Elegís servicio, profesional, día y horario, y dejás tu nombre y tu teléfono. No hace falta crear una cuenta. El turno queda pendiente hasta que el negocio lo confirme.",
    },
    {
      question: "¿Puedo cancelar o cambiar mi turno?",
      answer: `Sí, hablando con el negocio${contactWay}. Desde esta página no se cancela ni se cambia. Las condiciones, como la seña, las pone cada negocio.`,
    },
    {
      question: "¿Cómo me avisan?",
      answer:
        "El negocio usa el teléfono que dejaste al reservar para confirmarte el turno o avisarte de un cambio. Si querés saber cómo quedó tu pedido, podés consultarle.",
    },
  ];

  return (
    <>
      <section aria-labelledby="visita" data-testid="business-visit" className="ui-container ui-reveal py-10 md:py-16">
        <p className="ui-accent-eyebrow">Para tu visita</p>
        <h2 id="visita" className="ui-serif-title mt-3 text-3xl md:text-5xl">Cómo llegar y horarios</h2>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="ui-card p-6">
            <h3 className="ui-serif-title text-2xl">Dónde estamos</h3>

            <dl className="mt-4 space-y-3">
              {address && (
                <div>
                  <dt className="text-sm text-[var(--ui-muted)]">Dirección</dt>
                  <dd className="font-semibold break-words">{address}</dd>
                </div>
              )}

              <div>
                <dt className="text-sm text-[var(--ui-muted)]">Barrio</dt>
                <dd className="font-semibold">{city}</dd>
              </div>
            </dl>

            {address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${city}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ui-btn ui-btn-outline mt-5"
              >
                Ver en el mapa
              </a>
            )}
          </div>

          <div className="ui-card p-6">
            <h3 className="ui-serif-title text-2xl">Horarios por profesional</h3>

            <ul className="mt-4 divide-y divide-[var(--ui-border)]">
              {staff.map((member) => (
                <li
                  key={member.id}
                  data-testid="staff-hours"
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0"
                >
                  <span className="font-semibold">{member.name}</span>
                  <span>
                    {formatTime(member.workingHours.start)} a {formatTime(member.workingHours.end)}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-4 text-sm text-[var(--ui-muted)]">Los horarios libres se ven al reservar.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="preguntas" data-testid="business-faq" className="ui-container ui-reveal py-10 md:py-16">
        <p className="ui-accent-eyebrow">Antes de reservar</p>
        <h2 id="preguntas" className="ui-serif-title mt-3 text-3xl md:text-5xl">Preguntas frecuentes</h2>

        <div className="mt-8 max-w-3xl space-y-3">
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
      </section>
    </>
  );
}
