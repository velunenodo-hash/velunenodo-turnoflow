// "Mis turnos": las reservas que hizo esta persona desde este dispositivo. Se guardan solo en el
// navegador (nunca en un servidor) y no incluyen nombre ni teléfono. Con el almacenamiento
// bloqueado, o con datos rotos, simplemente no hay lista y nada se rompe.
import { readPref, writePref } from "./panelPrefs";

export const MY_BOOKINGS_KEY = "tf-mis-turnos";
const MAX_SAVED = 50;

export type SavedBooking = {
  code: string;
  slug: string;
  business: string;
  city: string;
  address?: string;
  whatsapp?: string;
  /** Texto para buscar el lugar en el mapa: la calle si está cargada, si no el nombre */
  mapsQuery: string;
  service: string;
  staff: string;
  date: string; // AAAA-MM-DD
  time: string; // HH:MM
  duration: string;
};

const text = (value: unknown, max = 200) => (typeof value === "string" && value.length <= max ? value : null);

function parseOne(raw: unknown): SavedBooking | null {
  if (typeof raw !== "object" || raw === null) return null;
  const item = raw as Record<string, unknown>;
  const code = text(item.code, 20);
  const slug = text(item.slug, 80);
  const business = text(item.business);
  const city = text(item.city);
  const mapsQuery = text(item.mapsQuery, 300);
  const service = text(item.service);
  const staff = text(item.staff);
  const date = text(item.date, 10);
  const time = text(item.time, 5);
  const duration = text(item.duration, 30);

  if (!code || !slug || !business || city === null || !mapsQuery || !service || !staff || !duration) return null;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !time || !/^\d{2}:\d{2}$/.test(time)) return null;

  const whatsapp = text(item.whatsapp, 40) ?? undefined;
  const address = text(item.address) ?? undefined;
  return { code, slug, business, city, address, whatsapp, mapsQuery, service, staff, date, time, duration };
}

/** Código corto y estable del turno, por ejemplo "T-4K9QZ2" (se calcula en el navegador). */
export function bookingCode(parts: { slug: string; date: string; time: string; staffId: number; serviceId: number }) {
  const source = `${parts.slug}|${parts.date}|${parts.time}|${parts.staffId}|${parts.serviceId}`;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return `T-${hash.toString(36).toUpperCase().padStart(6, "0").slice(0, 6)}`;
}

export function readMyBookings(): SavedBooking[] {
  try {
    const parsed: unknown = JSON.parse(readPref(MY_BOOKINGS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((raw) => {
      const item = parseOne(raw);
      return item ? [item] : [];
    });
  } catch {
    return [];
  }
}

/** Guarda un turno nuevo (si ya estaba el mismo código, lo reemplaza). */
export function saveMyBooking(booking: SavedBooking) {
  const others = readMyBookings().filter((item) => item.code !== booking.code);
  writePref(MY_BOOKINGS_KEY, JSON.stringify([booking, ...others].slice(0, MAX_SAVED)));
}

export function removeMyBooking(code: string) {
  writePref(MY_BOOKINGS_KEY, JSON.stringify(readMyBookings().filter((item) => item.code !== code)));
}

/** Hora y día de hoy en Argentina, sin depender de la zona del dispositivo. */
export function nowInArgentina(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";

  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** Separa en próximos (del más cercano al más lejano) y pasados (del más reciente al más viejo). */
export function splitBookings(list: SavedBooking[], now: Date = new Date()) {
  const current = nowInArgentina(now);
  const key = (item: SavedBooking) => `${item.date} ${item.time}`;
  const nowKey = `${current.date} ${current.time}`;

  return {
    upcoming: list.filter((item) => key(item) >= nowKey).sort((a, b) => key(a).localeCompare(key(b))),
    past: list.filter((item) => key(item) < nowKey).sort((a, b) => key(b).localeCompare(key(a))),
  };
}
