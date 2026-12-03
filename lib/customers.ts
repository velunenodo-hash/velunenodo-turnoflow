// Lista de clientes armada con los turnos que ya tiene el panel (no toca la base).
// Un cliente es una persona única por nombre y teléfono: "María López" con el mismo teléfono escrito
// de dos formas es la misma. Sin teléfono se distingue solo por el nombre.
import { normalizeArPhone } from "./whatsapp";

export type CustomerAppointment = {
  customer: string;
  customerPhone?: string;
  serviceId: number;
  date: string;
  time: string;
  status: "confirmed" | "pending" | "cancelled";
  /** Solo con cierre de turnos: si se marcó como realizado */
  done?: boolean;
};

export type Customer = {
  /** Identifica a la persona: nombre sin tildes ni mayúsculas + teléfono en formato internacional */
  key: string;
  name: string;
  phone?: string;
  /** Turnos que no se cancelaron (confirmados y pendientes) */
  visits: number;
  /** Con cierre de turnos: previstos o sin cerrar, que todavía no son visitas */
  uncounted: number;
  /** Turnos cancelados, aparte */
  cancelled: number;
  /** Fecha del último turno no cancelado ("2026-12-01"); sin ninguno, del último cancelado */
  lastDate: string;
  lastTime: string;
  /** El servicio que más pidió (ids), o null si solo tiene turnos cancelados */
  topServiceId: number | null;
  /** Todos sus turnos, del más nuevo al más viejo */
  history: CustomerAppointment[];
};

export function normalizeName(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function customerKey(name: string, phone?: string) {
  const digits = phone ? normalizeArPhone(phone) ?? phone.replace(/\D/g, "") : "";

  return `${normalizeName(name)}|${digits}`;
}

export function buildCustomers(appointments: CustomerAppointment[]): Customer[] {
  const groups = new Map<string, CustomerAppointment[]>();

  for (const appointment of appointments) {
    if (!appointment.customer.trim()) continue;

    const key = customerKey(appointment.customer, appointment.customerPhone);
    groups.set(key, [...(groups.get(key) ?? []), appointment]);
  }

  const customers: Customer[] = [];

  for (const [key, list] of groups) {
    const active = list.filter((item) => item.status !== "cancelled");
    const reference = active.length > 0 ? active : list;
    const last = [...reference].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))[0];
    const counts = new Map<number, number>();
    for (const item of active) counts.set(item.serviceId, (counts.get(item.serviceId) ?? 0) + 1);
    // Si hay empate gana el que pidió más recientemente
    const recentFirst = [...active].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    const top = recentFirst.reduce<number | null>(
      (best, item) => (best === null || (counts.get(item.serviceId) ?? 0) > (counts.get(best) ?? 0) ? item.serviceId : best),
      null,
    );
    const withPhone = [...list].reverse().find((item) => item.customerPhone?.trim());
    // Si lo escribieron de varias formas ("Ana Díaz", "ana diaz"), se muestra la más usada
    const spellings = new Map<string, number>();
    for (const item of list) {
      const spelling = item.customer.trim().replace(/\s+/g, " ");
      spellings.set(spelling, (spellings.get(spelling) ?? 0) + 1);
    }
    const name = [...spellings].sort((a, b) => b[1] - a[1])[0][0];

    customers.push({
      key,
      name,
      phone: withPhone?.customerPhone?.trim(),
      visits: active.filter((item) => item.done !== false).length,
      cancelled: list.length - active.length,
      uncounted: active.filter((item) => item.done === false).length,
      lastDate: last.date,
      lastTime: last.time.slice(0, 5),
      topServiceId: top,
      history: [...list].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
    });
  }

  // Primero los que vinieron más recientemente
  return customers.sort((a, b) => `${b.lastDate} ${b.lastTime}`.localeCompare(`${a.lastDate} ${a.lastTime}`) || a.name.localeCompare(b.name, "es"));
}
