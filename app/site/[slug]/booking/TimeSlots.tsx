import Link from "next/link";
import type { Service, StaffMember } from "../../../../data/businesses";
import { getTakenSlots } from "../../../../lib/availability";

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )}`;
}

function durationToMinutes(duration: string) {
  const hoursMatch = duration.match(/(\d+)\s*h/);
  const minutesMatch = duration.match(/(\d+)\s*min/);

  const hours = Number(hoursMatch?.[1] ?? 0);
  const minutes = Number(minutesMatch?.[1] ?? 0);

  return hours * 60 + minutes;
}

type TimeSlotsProps = {
  slug: string;
  service: Service;
  staff: StaffMember;
  date: string;
  time?: string;
};

// Horarios libres de una profesional en un día.
export default async function TimeSlots({ slug, service, staff, date, time }: TimeSlotsProps) {
  const takenSlots = await getTakenSlots(slug, staff.id, date);
  const serviceMinutes = durationToMinutes(service.duration);

  const allTimes = Array.from(
    {
      length:
        Math.floor(
          (timeToMinutes(staff.workingHours.end) -
            timeToMinutes(staff.workingHours.start) -
            serviceMinutes) /
            30,
        ) + 1,
    },
    (_, index) =>
      minutesToTime(timeToMinutes(staff.workingHours.start) + index * 30),
  );

  // Se ocultan los horarios que se pisan con un turno ya reservado
  const availableTimes = allTimes.filter((candidate) => {
    const start = timeToMinutes(candidate);
    const end = start + serviceMinutes;
    return !takenSlots.some((slot) => start < slot.end && end > slot.start);
  });

  if (availableTimes.length === 0) {
    return (
      <div className="mt-4 rounded-xl bg-[var(--biz-accent-soft)] p-4 text-center">
        <p>No quedan horarios disponibles ese día. Probá con otra fecha.</p>
        <a href="#fecha" className="ui-btn ui-btn-outline ui-btn-sm mt-3 bg-white">
          Elegir otra fecha
        </a>
      </div>
    );
  }

  return (
    <div className="ui-appear mt-4 grid grid-cols-3 gap-3">
      {availableTimes.map((availableTime) => (
        <Link
          key={availableTime}
          href={`/site/${slug}/booking?serviceId=${service.id}&staffId=${staff.id}&date=${date}&time=${availableTime}`}
          aria-current={time === availableTime ? "true" : undefined}
          className={`rounded-full border px-3 py-3 text-center font-semibold transition active:scale-[0.98] ${
            time === availableTime
              ? "border-transparent bg-[image:var(--ui-gradient)] text-white"
              : "border-[var(--ui-border-strong)] bg-white hover:bg-[var(--biz-accent-soft)]"
          }`}
        >
          {availableTime}
        </Link>
      ))}
    </div>
  );
}
