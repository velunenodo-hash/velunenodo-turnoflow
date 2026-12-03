import { PLAN_WHATSAPP_URL, type FreePlanUsage } from "../../lib/plans";

// "12 de 50 turnos este mes", con aviso desde el 80%.
export function PlanUsageBar({ used, limit }: FreePlanUsage) {
  if (limit === null) return null;
  const ratio = limit > 0 ? used / limit : 1;

  return (
    <section data-testid="plan-usage" aria-label="Uso del plan gratis" className="panel-card mt-4 p-4 print:hidden">
      <p className="flex flex-wrap justify-between gap-x-3 text-sm font-semibold">
        <span>{used} de {limit} turnos este mes</span>
        <span className="text-[var(--ui-muted)]">Plan gratis</span>
      </p>
      <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="panel-bar h-2 rounded-full" style={{ width: `${Math.min(ratio * 100, 100)}%` }} />
      </div>
      {ratio >= 0.8 && (
        <p data-testid="plan-warning" className="mt-2 text-sm text-amber-300">
          {ratio >= 1
            ? "Llegaste al tope del mes: tu página ya no toma reservas online para este mes. Vos podés seguir cargando turnos."
            : "Te quedan pocas reservas online este mes."}{" "}
          <a href={PLAN_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">
            Consultar por el plan pago
          </a>
        </p>
      )}
    </section>
  );
}

export function PaidFeatureCard({ title }: { title: string }) {
  return (
    <section data-testid="paid-feature" className="panel-card mt-4 p-4 sm:p-6">
      <h2 className="panel-title">{title}</h2>
      <p className="mt-2 font-semibold">Disponible en el plan pago</p>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">Tus turnos siguen guardados: no se pierde nada.</p>
      <a href={PLAN_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-sm ui-btn-outline mt-3">
        Consultar por WhatsApp
      </a>
    </section>
  );
}
