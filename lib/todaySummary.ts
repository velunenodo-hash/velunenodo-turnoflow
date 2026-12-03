// Cuentas del resumen "Hoy" del panel. Funciones puras: se prueban en tests/qa.mjs.
// Sin importaciones, para que la prueba pueda cargar este archivo directamente con Node.
const timeToMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const minutesToTime = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

type DayAppointment = { date: string; time: string; status: string; staffId: number; serviceId: number };
type Service = { id: number; duration: number; price: number };
type Staff = { id: number; name: string; workingHours: { start: string; end: string } };

export type FreeGap = { staffId: number; name: string; from: string; to: string };

// Huecos de al menos 30 minutos que quedan hoy, dentro del horario de cada profesional, desde `nowMinutes`.
export function freeGaps(
  appointments: DayAppointment[],
  services: Service[],
  staff: Staff[],
  date: string,
  nowMinutes: number
): FreeGap[] {
  // Los huecos empiezan en punto o y media, como los horarios que se ofrecen al reservar.
  const from = Math.ceil(nowMinutes / 30) * 30;

  return staff.flatMap((member) => {
    const end = timeToMinutes(member.workingHours.end);
    const busy = appointments
      .filter((item) => item.date === date && item.staffId === member.id && item.status !== "cancelled")
      .map((item) => {
        const start = timeToMinutes(item.time);
        return [start, start + (services.find((service) => service.id === item.serviceId)?.duration ?? 60)];
      })
      .sort((a, b) => a[0] - b[0]);

    const gaps: FreeGap[] = [];
    let cursor = Math.max(timeToMinutes(member.workingHours.start), from);

    for (const [start, stop] of [...busy, [end, end]]) {
      const limit = Math.min(start, end);
      if (limit - cursor >= 30) {
        gaps.push({ staffId: member.id, name: member.name, from: minutesToTime(cursor), to: minutesToTime(limit) });
      }
      cursor = Math.max(cursor, stop);
    }

    return gaps;
  });
}

// Lo que suman los turnos no cancelados de ese día.
export function estimatedIncome(appointments: DayAppointment[], services: Service[], date: string) {
  return appointments
    .filter((item) => item.date === date && item.status !== "cancelled")
    .reduce((total, item) => total + (services.find((service) => service.id === item.serviceId)?.price ?? 0), 0);
}
