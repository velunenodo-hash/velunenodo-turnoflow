import type { ReactNode } from "react";
import { formatPrice } from "../../../../lib/format";

type SummaryProps = {
  service: string;
  price: number;
  /** Duración total del turno (por ahora, un servicio por turno) */
  minutes: number;
  /** Lo elegido hasta ahora o lo que falta: "lun 7/12 · 10:00", "Elegí un horario" */
  detail: string;
};

// Servicio, momento y precio en dos renglones: lo que se ve fijo abajo en el celular.
export function BookingSummaryRow({ service, price, minutes, detail }: SummaryProps) {
  return (
    <div data-testid="booking-bar-summary" className="flex items-start justify-between gap-3 md:hidden">
      <div className="min-w-0">
        <p className="break-words text-sm font-bold leading-snug">{service}</p>
        <p className="break-words text-sm text-[var(--ui-muted)]">1 servicio · {minutes} min</p>
        <p className="break-words text-sm text-[var(--ui-muted)]">{detail}</p>
      </div>

      <p className="shrink-0 text-lg font-bold text-[var(--ui-accent)]">{formatPrice(price)}</p>
    </div>
  );
}

// Barra fija del celular, con el botón principal del paso. En pantallas grandes no se muestra:
// ahí el botón está en su lugar dentro de la pantalla.
export default function BookingBar({ children, ...summary }: SummaryProps & { children: ReactNode }) {
  return (
    <div data-testid="booking-bar" className="ui-booking-bar space-y-2 md:hidden">
      <BookingSummaryRow {...summary} />
      {children}
    </div>
  );
}
