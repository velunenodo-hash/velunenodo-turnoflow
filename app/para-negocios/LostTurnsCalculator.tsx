"use client";

import { useState } from "react";
import { formatPrice } from "../../lib/format";

// Un mes tiene en promedio 52 semanas / 12 meses.
const WEEKS_PER_MONTH = 52 / 12;

type Field = {
  key: "turns" | "absence" | "price" | "avoided";
  label: string;
  min: number;
  max: number;
  step: number;
  show: (value: number) => string;
};

const FIELDS: Field[] = [
  { key: "turns", label: "Turnos por semana", min: 5, max: 200, step: 5, show: String },
  { key: "absence", label: "Clientes que faltan sin avisar", min: 0, max: 40, step: 1, show: (v) => `${v}%` },
  { key: "price", label: "Precio promedio de un turno", min: 2000, max: 100000, step: 1000, show: formatPrice },
  { key: "avoided", label: "Ausencias que suponés evitar recordando el turno", min: 0, max: 60, step: 5, show: (v) => `${v}%` },
];

// Cuánto se va en turnos a los que nadie llega. Todo se calcula en el navegador: no se guarda ni se envía nada.
export default function LostTurnsCalculator() {
  // Valores de arranque de ejemplo: cada dueño pone los suyos.
  const [values, setValues] = useState({ turns: 40, absence: 10, price: 15000, avoided: 30 });

  const missed = values.turns * WEEKS_PER_MONTH * (values.absence / 100);
  const lost = missed * values.price;
  const recovered = lost * (values.avoided / 100);
  // Redondeado a cientos: es una estimación, no una cuenta al peso.
  const money = (value: number) => formatPrice(Math.round(value / 100) * 100);

  return (
    <div data-testid="calculator" className="mt-8 grid gap-4 lg:grid-cols-2">
      <div className="ui-card flex flex-col gap-4 p-5">
        {FIELDS.map((field) => (
          <label key={field.key} className="block font-semibold">
            <span className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span>{field.label}</span>
              <span aria-hidden="true" className="text-[var(--ui-accent)]">
                {field.show(values[field.key])}
              </span>
            </span>
            <input
              type="range"
              aria-label={field.label}
              aria-valuetext={field.show(values[field.key])}
              data-testid={`calc-${field.key}`}
              min={field.min}
              max={field.max}
              step={field.step}
              value={values[field.key]}
              onChange={(event) => setValues({ ...values, [field.key]: Number(event.target.value) })}
              className="h-11 w-full accent-[var(--ui-accent)]"
            />
          </label>
        ))}
      </div>

      <div className="ui-card flex flex-col justify-center gap-5 p-5" aria-live="polite">
        <p>
          <span className="block text-[var(--ui-muted)]">Se te podrían estar yendo por mes, aproximadamente</span>
          <strong data-testid="calc-lost" className="ui-gradient-text block break-words text-4xl font-bold">
            {money(lost)}
          </strong>
          <span className="block text-sm text-[var(--ui-muted)]">
            Unos <span data-testid="calc-missed">{Math.round(missed)}</span> turnos perdidos por mes.
          </span>
        </p>
        <p>
          <span className="block text-[var(--ui-muted)]">Si se cumple tu suposición, con recordatorios podrías recuperar</span>
          <strong data-testid="calc-recovered" className="block break-words text-2xl font-bold">
            {money(recovered)} por mes
          </strong>
        </p>
        <p className="text-sm leading-6 text-[var(--ui-muted)]">
          Es una estimación con los números que ponés, no una promesa: el resultado real depende de tu negocio y de
          tus clientes. Los recordatorios los mandás vos por WhatsApp, con el mensaje ya escrito.
        </p>
      </div>
    </div>
  );
}
