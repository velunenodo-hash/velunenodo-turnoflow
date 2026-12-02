"use client";

import { useEffect, useState } from "react";
import { openStatus, type HoursRange, type OpenStatus } from "../../../lib/openNow";

/* Etiqueta "Abierto ahora / Cerrado". Se calcula en el navegador (con hora de Argentina) y se renueva cada minuto. */
export default function OpenNow({ ranges }: { ranges: HoursRange[] }) {
  const [status, setStatus] = useState<OpenStatus | null>(null);
  const key = JSON.stringify(ranges);

  useEffect(() => {
    const update = () => setStatus(openStatus(JSON.parse(key) as HoursRange[]));
    queueMicrotask(update);
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [key]);

  if (!status) return null;

  return (
    <p
      data-testid="open-now"
      data-open={status.open}
      role="status"
      className={`mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${
        status.open ? "bg-emerald-100 text-emerald-900" : "bg-neutral-200 text-neutral-900"
      }`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${status.open ? "bg-emerald-600" : "bg-neutral-500"}`} />
      {status.text}
    </p>
  );
}
