import type { StaffMember } from "../data/businesses";
import { getTakenSlots } from "./availability";
import { toLocalISODate } from "./dates";
import { freeTimes, timeToMinutes } from "./slots";

type Hours = Pick<StaffMember, "workingHours">;

// Suma días a una fecha AAAA-MM-DD (en hora local, sin saltos por el huso horario).
export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return toLocalISODate(new Date(year, month - 1, day + days));
}

// Los `count` horarios libres más cercanos a `around` ese mismo día (sin contar `around`), ordenados por hora.
export async function nearbyTimes(opts: {
  slug: string;
  staffId: number;
  staff: Hours;
  serviceMinutes: number;
  date: string;
  around: string;
  count?: number;
}): Promise<string[]> {
  const taken = await getTakenSlots(opts.slug, opts.staffId, opts.date);
  const target = timeToMinutes(opts.around);

  return freeTimes(opts.staff, opts.serviceMinutes, taken)
    .filter((time) => time !== opts.around)
    .sort((a, b) => Math.abs(timeToMinutes(a) - target) - Math.abs(timeToMinutes(b) - target) || timeToMinutes(a) - timeToMinutes(b))
    .slice(0, opts.count ?? 3)
    .sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
}

// El primer día después de `fromDate` (hasta `days` días) en que alguno de los profesionales tiene lugar.
export async function nextDayWithRoom(opts: {
  slug: string;
  staffList: { id: number; workingHours: Hours["workingHours"] }[];
  serviceMinutes: number;
  fromDate: string;
  days?: number;
}): Promise<{ date: string; firstTime: string } | null> {
  const dates = Array.from({ length: opts.days ?? 7 }, (_, index) => addDays(opts.fromDate, index + 1));
  const perDay = await Promise.all(
    dates.map(async (date) => {
      const times = await Promise.all(
        opts.staffList.map(async (staff) => freeTimes(staff, opts.serviceMinutes, await getTakenSlots(opts.slug, staff.id, date))),
      );
      const first = times.flat().sort((a, b) => timeToMinutes(a) - timeToMinutes(b))[0];
      return first ? { date, firstTime: first } : null;
    }),
  );

  return perDay.find(Boolean) ?? null;
}
