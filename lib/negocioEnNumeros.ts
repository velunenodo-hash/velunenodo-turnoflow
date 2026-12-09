// Cuentas de "Mi negocio en números" del panel. Funciones puras: se prueban en tests/qa.mjs.
// Sin importaciones, para que la prueba pueda cargar este archivo directamente con Node.

type Turno = { date: string; status: string; serviceId: number; staffId: number; customer: string; customerPhone?: string };
type Servicio = { id: number; name: string };
type Persona = { id: number; name: string };

export type Numeros = {
  /** Turnos del mes (sin contar los cancelados) y los del mes anterior */
  mes: number;
  mesAnterior: number;
  cancelados: number;
  servicioTop: { name: string; total: number } | null;
  personaTop: { name: string; total: number } | null;
  /** Clientes con 2 o más turnos no cancelados */
  repiten: number;
  /** Turnos por semana (lunes a domingo) de las últimas 4, la actual al final */
  semanas: { desde: string; total: number }[];
  /** Sin ningún turno cargado */
  vacio: boolean;
};

const pad = (value: number) => String(value).padStart(2, "0");

function addDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const moment = new Date(Date.UTC(year, month - 1, day + days));
  return `${moment.getUTCFullYear()}-${pad(moment.getUTCMonth() + 1)}-${pad(moment.getUTCDate())}`;
}

function mondayOf(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = domingo
  return addDays(date, -((weekday + 6) % 7));
}

// El mismo cliente por teléfono (solo números) o, sin teléfono, por nombre sin tildes ni mayúsculas.
function clientKey(turno: Turno) {
  const digits = (turno.customerPhone ?? "").replace(/\D/g, "");
  if (digits.length >= 6) return `t:${digits.slice(-8)}`;
  return `n:${turno.customer.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()}`;
}

function top(counts: Map<number, number>, names: { id: number; name: string }[]) {
  let best: { name: string; total: number } | null = null;
  for (const [id, total] of counts) {
    const name = names.find((item) => item.id === id)?.name;
    if (name && (!best || total > best.total)) best = { name, total };
  }
  return best;
}

/** `today` es la fecha de hoy (AAAA-MM-DD). */
export function negocioEnNumeros(turnos: Turno[], servicios: Servicio[], personal: Persona[], today: string): Numeros {
  const month = today.slice(0, 7);
  const [year, monthNumber] = month.split("-").map(Number);
  const previous = monthNumber === 1 ? `${year - 1}-12` : `${year}-${pad(monthNumber - 1)}`;
  const active = turnos.filter((turno) => turno.status !== "cancelled");

  const services = new Map<number, number>();
  const staff = new Map<number, number>();
  let mes = 0;
  let mesAnterior = 0;
  for (const turno of active) {
    if (turno.date.startsWith(previous)) mesAnterior++;
    if (!turno.date.startsWith(month)) continue;
    mes++;
    services.set(turno.serviceId, (services.get(turno.serviceId) ?? 0) + 1);
    staff.set(turno.staffId, (staff.get(turno.staffId) ?? 0) + 1);
  }

  const perClient = new Map<string, number>();
  for (const turno of active) perClient.set(clientKey(turno), (perClient.get(clientKey(turno)) ?? 0) + 1);

  const thisMonday = mondayOf(today);
  const semanas = [3, 2, 1, 0].map((back) => {
    const desde = addDays(thisMonday, -7 * back);
    const hasta = addDays(desde, 6);
    return { desde, total: active.filter((turno) => turno.date >= desde && turno.date <= hasta).length };
  });

  return {
    mes,
    mesAnterior,
    cancelados: turnos.filter((turno) => turno.status === "cancelled" && turno.date.startsWith(month)).length,
    servicioTop: top(services, servicios),
    personaTop: top(staff, personal),
    repiten: [...perClient.values()].filter((count) => count >= 2).length,
    semanas,
    vacio: turnos.length === 0,
  };
}
