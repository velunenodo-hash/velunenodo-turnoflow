import Link from "next/link";
import type { Service, StaffMember } from "../../../../data/businesses";
import { getTakenSlots } from "../../../../lib/availability";
import { durationToMinutes, freeTimes, mergeFreeTimes } from "../../../../lib/slots";

type TimeSlotsProps = {
  slug: string;
  service: Service;
  // Un solo profesional, o todos los que hacen el servicio con `anyStaff` ("Cualquier profesional")
  staffList: StaffMember[];
  anyStaff?: boolean;
  date: string;
  time?: string;
};

// Horarios libres de un profesional (o de cualquiera) en un día.
export default async function TimeSlots({ slug, service, staffList, anyStaff = false, date, time }: TimeSlotsProps) {
  const serviceMinutes = durationToMinutes(service.duration);
  const entries = await Promise.all(
    staffList.map(async (staff) => ({
      staff,
      times: freeTimes(staff, serviceMinutes, await getTakenSlots(slug, staff.id, date)),
    })),
  );
  const availableTimes = mergeFreeTimes(entries);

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
      {availableTimes.map(({ time: availableTime, staff }) => (
        <Link
          key={availableTime}
          href={`/site/${slug}/booking?serviceId=${service.id}&staffId=${staff.id}${anyStaff ? "&any=1" : ""}&date=${date}&time=${availableTime}`}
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
