import type { StaffMember } from "../data/businesses";
import type { TakenSlot } from "./availability";

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function durationToMinutes(duration: string) {
  const hoursMatch = duration.match(/(\d+)\s*h/);
  const minutesMatch = duration.match(/(\d+)\s*min/);

  return Number(hoursMatch?.[1] ?? 0) * 60 + Number(minutesMatch?.[1] ?? 0);
}

// Horarios libres (cada 30 minutos) de un profesional: dentro de su horario y sin pisar turnos ya reservados.
export function freeTimes(staff: Pick<StaffMember, "workingHours">, serviceMinutes: number, taken: TakenSlot[]): string[] {
  const start = timeToMinutes(staff.workingHours.start);
  const end = timeToMinutes(staff.workingHours.end);
  const count = Math.floor((end - start - serviceMinutes) / 30) + 1;

  return Array.from({ length: Math.max(count, 0) }, (_, index) => minutesToTime(start + index * 30)).filter((candidate) => {
    const from = timeToMinutes(candidate);
    const to = from + serviceMinutes;
    return !taken.some((slot) => from < slot.end && to > slot.start);
  });
}

// "Cualquier profesional": une los horarios libres de todos. Cada horario queda a nombre del primero
// de la lista que lo tiene libre, así el turno siempre se guarda con un profesional real.
export function mergeFreeTimes(entries: { staff: StaffMember; times: string[] }[]): { time: string; staff: StaffMember }[] {
  const byTime = new Map<string, StaffMember>();

  for (const { staff, times } of entries) {
    for (const time of times) if (!byTime.has(time)) byTime.set(time, staff);
  }

  return [...byTime.entries()]
    .sort(([a], [b]) => timeToMinutes(a) - timeToMinutes(b))
    .map(([time, staff]) => ({ time, staff }));
}
