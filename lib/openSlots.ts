// Horarios realmente libres para Explorar y Guardados. Usa la misma disponibilidad que la reserva
// (getTakenSlots + freeTimes); además, de hoy no ofrece las horas que ya pasaron.
import { getAllServices, type Business, type Service, type StaffMember } from "../data/businesses";
import { getTakenSlots } from "./availability";
import { durationToMinutes, freeTimes, mergeFreeTimes, timeToMinutes } from "./slots";
import { addDays } from "./suggestions";

export const BOOKABLE_DAYS = 7;

/** Fecha y hora de ahora en Argentina. */
export function argentinaNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export const bookableDays = (today = argentinaNow().date, days = BOOKABLE_DAYS) =>
  Array.from({ length: days }, (_, index) => addDays(today, index));

export const staffFor = (business: Business, service: Service) =>
  business.staff.filter((member) => service.staffIds.includes(member.id));

/** El servicio más corto que alguien hace. */
export function shortestService(business: Business): Service | undefined {
  return getAllServices(business)
    .filter((service) => staffFor(business, service).length > 0)
    .sort((a, b) => durationToMinutes(a.duration) - durationToMinutes(b.duration))[0];
}

export async function openSlots(slug: string, staffList: StaffMember[], service: Service, date: string) {
  const minutes = durationToMinutes(service.duration);
  const entries = await Promise.all(
    staffList.map(async (staff) => ({ staff, times: freeTimes(staff, minutes, await getTakenSlots(slug, staff.id, date)) })),
  );
  const now = argentinaNow();
  return mergeFreeTimes(entries).filter(({ time }) => date > now.date || (date === now.date && timeToMinutes(time) > now.minutes));
}

export type FirstSlot = { serviceId: number; staffId: number; date: string; time: string };

/** Primer horario libre de los próximos `days` días para el servicio más corto; null si no hay lugar. */
export async function firstOpenSlot(business: Business, days = BOOKABLE_DAYS): Promise<FirstSlot | null> {
  const service = shortestService(business);
  if (!service) return null;
  // De a un día: casi siempre alcanza con la primera consulta.
  for (const date of bookableDays(argentinaNow().date, days)) {
    const [first] = await openSlots(business.slug, staffFor(business, service), service, date);
    if (first) return { serviceId: service.id, staffId: first.staff.id, date, time: first.time };
  }
  return null;
}
