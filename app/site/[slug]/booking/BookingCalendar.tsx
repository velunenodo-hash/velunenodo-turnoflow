import Link from "next/link";
import type { ReactNode } from "react";
import type { StaffMember } from "../../../../data/businesses";
import { getTakenSlots } from "../../../../lib/availability";
import { formatDateLong } from "../../../../lib/format";
import { freeTimes, mergeFreeTimes } from "../../../../lib/slots";
import CalendarKeys from "./CalendarKeys";

const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto",
  "Septiembre", "Octubre", "Noviembre", "Diciembre"];
// Cuántos meses hacia adelante se puede mirar
const MONTHS_AHEAD = 3;
// Con esta cantidad de horarios libres (o menos) el día se marca como "pocos lugares"
const FEW = 3;

const pad = (n: number) => String(n).padStart(2, "0");
const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const monthFromIndex = (index: number) => `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;

type Props = {
  slug: string;
  serviceId: number;
  serviceMinutes: number;
  staffList: StaffMember[];
  staffParam: string | number;
  today: string;
  date?: string;
  month?: string;
  /** Qué mostrar si en el mes no queda ningún día con lugar */
  empty?: ReactNode;
};

// Mes completo: los días sin lugar no se pueden elegir y los que tienen pocos quedan marcados.
export default async function BookingCalendar({ slug, serviceId, serviceMinutes, staffList, staffParam, today, date, month, empty }: Props) {
  const first = monthIndex(today);
  const asked = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : date?.slice(0, 7);
  const index = Math.min(Math.max(asked ? monthIndex(asked) || first : first, first), first + MONTHS_AHEAD);
  const shown = monthFromIndex(index);
  const year = Math.floor(index / 12);
  const monthNumber = index % 12;
  const length = new Date(year, monthNumber + 1, 0).getDate();
  // Columnas vacías antes del día 1 (la semana empieza el lunes)
  const offset = (new Date(year, monthNumber, 1).getDay() + 6) % 7;

  const days = await Promise.all(
    Array.from({ length }, async (_, i) => {
      const iso = `${shown}-${pad(i + 1)}`;
      if (iso < today) return { iso, day: i + 1, free: null };
      const entries = await Promise.all(
        staffList.map(async (staff) => ({
          staff,
          times: freeTimes(staff, serviceMinutes, await getTakenSlots(slug, staff.id, iso)),
        })),
      );
      return { iso, day: i + 1, free: mergeFreeTimes(entries).length };
    }),
  );

  const base = `/site/${slug}/booking?serviceId=${serviceId}&staffId=${staffParam}`;
  const monthHref = (target: number) => `${base}${date ? `&date=${date}` : ""}&mes=${monthFromIndex(target)}#fecha`;
  const arrow = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-xl font-bold";

  return (
    <div data-testid="booking-calendar" className="-mx-3 mt-4">
      <div className="flex items-center justify-between">
        {index > first ? (
          <Link href={monthHref(index - 1)} scroll={false} aria-label="Mes anterior" className={`${arrow} text-[var(--ui-accent)]`}>‹</Link>
        ) : (
          <span aria-hidden="true" className={`${arrow} opacity-30`}>‹</span>
        )}
        <h3 aria-live="polite" className="font-bold">{MONTHS[monthNumber]} {year}</h3>
        {index < first + MONTHS_AHEAD ? (
          <Link href={monthHref(index + 1)} scroll={false} aria-label="Mes siguiente" className={`${arrow} text-[var(--ui-accent)]`}>›</Link>
        ) : (
          <span aria-hidden="true" className={`${arrow} opacity-30`}>›</span>
        )}
      </div>

      <div aria-hidden="true" className="grid grid-cols-7 text-center text-sm text-[var(--ui-muted)]">
        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((name) => <span key={name}>{name}</span>)}
      </div>

      <CalendarKeys>
        {Array.from({ length: offset }, (_, i) => <span key={`empty-${i}`} />)}
        {days.map(({ iso, day, free }) => {
          const cell = "flex min-h-11 flex-col items-center justify-center rounded-xl text-sm leading-none";
          if (free === null || free === 0) {
            const reason = free === 0 ? "completo, sin lugar" : "ya pasó";
            return (
              <span key={iso} data-date={iso} data-state={free === 0 ? "full" : "past"} className={`${cell} text-[var(--ui-muted)] ${free === 0 ? "line-through" : "font-normal"}`}>
                <span aria-hidden="true">{day}</span>
                <span className="sr-only">{formatDateLong(iso)}: {reason}</span>
              </span>
            );
          }
          const few = free <= FEW;
          const selected = iso === date;
          return (
            <Link
              key={iso}
              href={`${base}&date=${iso}`}
              scroll={false}
              prefetch={false}
              data-date={iso}
              data-day={day}
              data-state={few ? "few" : "free"}
              aria-current={selected ? "date" : undefined}
              aria-label={`${formatDateLong(iso)}${few ? ", pocos lugares" : ""}`}
              className={`${cell} font-semibold ${selected ? "bg-[image:var(--ui-gradient)] text-white" : "hover:bg-[var(--biz-accent-soft)]"}`}
            >
              {day}
              <span aria-hidden="true" className={`mt-1 h-1.5 w-1.5 rounded-full ${few ? (selected ? "bg-white" : "bg-[var(--ui-accent)]") : ""}`} />
            </Link>
          );
        })}
      </CalendarKeys>

      {days.every(({ free }) => !free) && <div className="px-3">{empty}</div>}

      <p className="mt-2 px-3 text-sm text-[var(--ui-muted)]">
        Con punto: quedan pocos lugares. Tachado: el día está completo.
      </p>
    </div>
  );
}
