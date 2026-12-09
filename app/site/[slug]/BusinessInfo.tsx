import type { Business } from "../../../data/businesses";
import DirectionsLink from "../../components/DirectionsLink";
import { formatTime } from "../../../lib/format";
import OpenNow from "./OpenNow";

/*
  "Cómo llegar y horarios" y preguntas frecuentes. Solo muestra datos cargados del negocio:
  si falta uno (la dirección, por ejemplo), esa línea no aparece.
*/
export default function BusinessInfo({ business }: { business: Business }) {
  const { address, city, staff } = business;
  const questions = business.faqs ?? [];

  return (
    <div className="space-y-5">
      <section aria-labelledby="visita" data-testid="business-visit">
        <h3 id="visita" className="ui-serif-title text-xl">Cómo llegar y horarios</h3>

        <div className="ui-card mt-3 p-4">
          <dl className="space-y-2">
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

          <DirectionsLink business={business} className="ui-btn ui-btn-outline ui-btn-sm mt-3" />

          <h4 className="mt-5 font-bold">Horarios por profesional</h4>
          <div className="mt-2">
            <OpenNow ranges={staff.map((member) => member.workingHours)} />
          </div>

          <ul className="mt-2 divide-y divide-[var(--ui-border)]">
            {staff.map((member) => (
              <li
                key={member.id}
                data-testid="staff-hours"
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0"
              >
                <span className="font-semibold">{member.name}</span>
                <span>
                  {formatTime(member.workingHours.start)} a {formatTime(member.workingHours.end)}
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-sm text-[var(--ui-muted)]">Los horarios libres se ven al reservar.</p>
        </div>
      </section>

      {questions.length > 0 && (
        <section aria-labelledby="preguntas" data-testid="business-faq">
          <h3 id="preguntas" className="ui-serif-title text-xl">Preguntas frecuentes</h3>

          <div className="mt-3 space-y-2">
            {questions.map((item) => (
              <details key={item.question} className="ui-card group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-card)] px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span aria-hidden="true" className="text-2xl leading-none text-[var(--ui-accent)] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="px-4 pb-4 leading-7 text-[var(--ui-muted)]">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
