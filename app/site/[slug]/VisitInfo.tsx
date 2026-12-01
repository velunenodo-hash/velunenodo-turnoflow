import type { Business } from "../../../data/businesses";
import { formatTime } from "../../../lib/format";
import DirectionsLink from "../../components/DirectionsLink";

// "Cómo llegar y horarios": solo con datos cargados. Lo que falta, no se muestra.
export default function VisitInfo({ business }: { business: Business }) {
  return (
    <section aria-labelledby="visita" data-testid="business-visit" className="ui-container ui-reveal py-10 md:py-16">
      <p className="ui-accent-eyebrow">Tu visita</p>
      <h2 id="visita" className="ui-serif-title mt-3 text-3xl md:text-5xl">
        Cómo llegar y horarios
      </h2>

      <div className="mt-8 grid items-start gap-4 md:grid-cols-2">
        <div className="ui-card p-6">
          <h3 className="ui-serif-title text-2xl">Dónde queda</h3>
          {business.direccion && (
            <p data-testid="business-address" className="mt-3 break-words font-semibold">
              {business.direccion}
            </p>
          )}
          <p className="mt-2 text-[var(--ui-muted)]">{business.zona ?? business.city}</p>
          <DirectionsLink business={business} className="ui-btn ui-btn-outline mt-5 w-full sm:w-auto" />
        </div>

        {business.staff.length > 0 && (
          <div className="ui-card p-6">
            <h3 className="ui-serif-title text-2xl">Horarios por profesional</h3>
            <dl className="mt-3 divide-y divide-[var(--ui-border)]">
              {business.staff.map((member) => (
                <div key={member.id} data-testid="staff-hours" className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3">
                  <dt className="min-w-0 break-words font-semibold">{member.name}</dt>
                  <dd className="text-[var(--ui-muted)]">
                    {formatTime(member.workingHours.start)} a {formatTime(member.workingHours.end)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
