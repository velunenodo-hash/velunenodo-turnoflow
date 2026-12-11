"use client";

import { usePathname, useRouter } from "next/navigation";
import type { FormEvent } from "react";

type Props = {
  serviceId: number;
  staffParam: string | number;
  date?: string;
  today: string;
  /** Abierto de entrada (por ejemplo, si la fecha escrita ya pasó) */
  open?: boolean;
};

// "Escribir la fecha", plegado: al completar una fecha válida se muestran los horarios
// sin botón intermedio y sin que la pantalla vuelva arriba.
export default function DateField({ serviceId, staffParam, date, today, open = false }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const go = (value: string) =>
    router.push(`${pathname}?serviceId=${serviceId}&staffId=${staffParam}&date=${value}`, { scroll: false });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("date");
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) go(value);
  }

  return (
    <details open={open} className="mt-3 text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-[var(--ui-accent)]">
        Escribir la fecha
      </summary>
      {/* Sin JavaScript, Enter envía el formulario igual */}
      <form id="booking-date" method="get" onSubmit={onSubmit} className="mt-1 max-w-56">
        <input type="hidden" name="serviceId" value={serviceId} />
        <input type="hidden" name="staffId" value={staffParam} />
        <input
          key={`${staffParam}-${date ?? ""}`}
          type="date"
          name="date"
          aria-label="Fecha del turno"
          defaultValue={date}
          min={today}
          required
          onChange={(event) => {
            const value = event.currentTarget.value;
            // Mientras se escribe el año el valor pasa por fechas viejas (0002-…): solo cuenta una fecha desde hoy
            if (/^\d{4}-\d{2}-\d{2}$/.test(value) && value >= today && value !== date) go(value);
          }}
          className="ui-field"
        />
      </form>
    </details>
  );
}
