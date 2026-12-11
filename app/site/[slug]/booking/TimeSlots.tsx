import Link from "next/link";
import type { Service, StaffMember } from "../../../../data/businesses";
import { getTakenSlots } from "../../../../lib/availability";
import { durationToMinutes, freeTimes, mergeFreeTimes, timeToMinutes } from "../../../../lib/slots";
import { nextDayWithRoom } from "../../../../lib/suggestions";
import { formatDateLong } from "../../../../lib/format";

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

  const staffParam = anyStaff ? "any" : staffList[0]?.id;

  if (availableTimes.length === 0) {
    // El próximo día con lugar, para no dejar a la persona sin salida
    const next = await nextDayWithRoom({ slug, staffList, serviceMinutes, fromDate: date });

    return (
      <div data-testid="no-slots" className="mt-4 rounded-xl bg-[var(--biz-accent-soft)] p-4 text-center">
        <p>No quedan horarios disponibles ese día. Probá con otra fecha.</p>
        {next && (
          <Link
            href={`/site/${slug}/booking?serviceId=${service.id}&staffId=${staffParam}&date=${next.date}`}
            scroll={false}
            data-testid="next-day"
            className="ui-btn ui-btn-primary ui-btn-sm mt-3"
          >
            Hay lugar el {formatDateLong(next.date)} desde las {next.firstTime}
          </Link>
        )}
        <a href="#fecha" className="ui-btn ui-btn-outline ui-btn-sm mt-3 bg-white">
          Elegir otra fecha
        </a>
      </div>
    );
  }

  // Si el horario elegido se ocupó mientras tanto, se ofrecen los 3 libres más cercanos
  const gone = time && !availableTimes.some((slot) => slot.time === time);
  const closest = gone
    ? [...availableTimes]
        .sort((a, b) => Math.abs(timeToMinutes(a.time) - timeToMinutes(time)) - Math.abs(timeToMinutes(b.time) - timeToMinutes(time)))
        .slice(0, 3)
        .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time))
    : [];

  return (
    <>
      {gone && (
        <div role="alert" data-testid="slot-gone" className="mt-4 rounded-xl bg-red-50 p-4 text-red-700">
          <p className="font-semibold">Ese horario ya no está. Probá con:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {closest.map(({ time: near, staff }) => (
              <Link
                key={near}
                href={`/site/${slug}/booking?serviceId=${service.id}&staffId=${staff.id}${anyStaff ? "&any=1" : ""}&date=${date}&time=${near}`}
                scroll={false}
                className="ui-btn ui-btn-outline ui-btn-sm bg-white text-[var(--ui-text)]"
              >
                {near}
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="ui-appear mt-4 grid grid-cols-3 gap-3">
      {availableTimes.map(({ time: availableTime, staff }) => (
        <Link
          key={availableTime}
          href={`/site/${slug}/booking?serviceId=${service.id}&staffId=${staff.id}${anyStaff ? "&any=1" : ""}&date=${date}&time=${availableTime}`}
          scroll={false}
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
    </>
  );
}
