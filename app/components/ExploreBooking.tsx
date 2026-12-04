"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type TouchEvent } from "react";
import { getAllServices, type Business, type StaffMember } from "../../data/businesses";
import { HONEYPOT_FIELD } from "../../lib/bookingGuard";
import { formatDateLong, formatDateShort, formatPrice } from "../../lib/format";
import { bookingCode } from "../../lib/myBookings";
import { argentinaNow, bookableDays, openSlots, shortestService, staffFor, type FirstSlot } from "../../lib/openSlots";
import { addDays } from "../../lib/suggestions";
import { checkBookingForm, readBookingMemory, sendBooking } from "../../lib/submitBooking";
import { MAX_PERSON_NAME, MAX_PHONE } from "../../lib/validation";
import { buildWhatsAppLink } from "../../lib/whatsapp";
import { Spinner } from "./Loading";

type ExploreBookingProps = {
  business: Business;
  /** Horario que ya viene elegido (por ejemplo, desde "Hoy 17:30 libre") */
  preset?: FirstSlot;
  onClose: () => void;
  onBooked?: () => void;
};

type Slot = { time: string; staff: StaffMember };

/** "Hoy", "Mañana" o "Vie 4 dic" */
export function dayLabel(date: string, today = argentinaNow().date) {
  if (date === today) return "Hoy";
  if (date === addDays(today, 1)) return "Mañana";
  return formatDateShort(date);
}

const chip = "ui-chip shrink-0";

// Hoja que sube desde abajo para reservar sin salir de Explorar. Se cierra con el botón, con Escape
// o deslizándola hacia abajo.
export default function ExploreBooking({ business, preset, onClose, onBooked }: ExploreBookingProps) {
  const services = getAllServices(business).filter((item) => staffFor(business, item).length > 0);
  const [serviceId, setServiceId] = useState(preset?.serviceId ?? shortestService(business)?.id);
  const service = services.find((item) => item.id === serviceId) ?? services[0];
  const team = service ? staffFor(business, service) : [];
  const [staffChoice, setStaffChoice] = useState<number | "any">("any");
  // Si el horario elegido es de más adelante que la semana, se muestran también esos días.
  const [days] = useState(() => {
    const week = bookableDays();
    return preset && preset.date > week[week.length - 1] ? bookableDays(week[0], 14) : week;
  });
  const [date, setDate] = useState(preset?.date ?? days[0]);
  const [picked, setPicked] = useState(preset?.time ?? "");
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; slots: Slot[] } | null>(null);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  // El negocio no toma más reservas online ese mes: se ofrece escribirle.
  const [atLimit, setAtLimit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<{ staff: string; time: string; code: string } | null>(null);
  const openedAt = useRef(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(0);
  const dragFrom = useRef<number | null>(null);
  // Con el teclado del celular abierto, la hoja queda encima: el botón de confirmar no se tapa.
  const [viewport, setViewport] = useState<{ height: number; bottom: number } | null>(null);

  const key = `${service?.id}|${staffChoice}|${date}|${reload}`;
  const slots = loaded?.key === key ? loaded.slots : null;
  const selected = slots?.find((slot) => slot.time === picked);

  useEffect(() => {
    openedAt.current = Date.now();
    closeRef.current?.focus();
    queueMicrotask(() => {
      const data = readBookingMemory();
      if (!data) return;
      setCustomer(data.customer);
      setPhone(data.phone);
      setRemember(true);
    });
  }, []);

  useEffect(() => {
    const visual = window.visualViewport;
    if (!visual) return;
    const update = () =>
      setViewport({ height: visual.height, bottom: Math.max(0, window.innerHeight - visual.height - visual.offsetTop) });
    update();
    visual.addEventListener("resize", update);
    visual.addEventListener("scroll", update);
    return () => {
      visual.removeEventListener("resize", update);
      visual.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const current = getAllServices(business).find((item) => item.id === Number(key.split("|")[0]));
    if (!current) return;
    const list = staffFor(business, current).filter((member) => staffChoice === "any" || member.id === staffChoice);
    openSlots(business.slug, list, current, date).then((result) => {
      if (alive) setLoaded({ key, slots: result });
    });
    return () => {
      alive = false;
    };
  }, [business, key, staffChoice, date]);

  const limitLink =
    atLimit && !business.example && service && selected
      ? buildWhatsAppLink(
          business.whatsapp ?? "",
          `Hola ${business.name}, soy ${customer.trim()}. Quiero un turno de ${service.name} con ${selected.staff.name} el ${formatDateLong(date).toLowerCase()} a las ${selected.time}.`
        )
      : null;

  const change = (apply: () => void) => {
    setAtLimit(false);
    apply();
    setPicked("");
    setError("");
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!service || !selected) return;
    setError("");
    setAtLimit(false);
    const formError = checkBookingForm(customer, phone, String(new FormData(event.currentTarget).get(HONEYPOT_FIELD) ?? ""));
    if (formError) {
      setError(formError);
      return;
    }

    setSaving(true);
    const input = { slug: business.slug, serviceId: service.id, staffId: selected.staff.id, date, time: selected.time, customer, phone };
    const result = await sendBooking({
      input,
      openedAt: openedAt.current,
      remember,
      details: {
        business: business.name,
        city: business.city,
        address: business.address,
        whatsapp: business.example ? undefined : business.whatsapp,
        mapsQuery: `${business.address || business.name}, ${business.zona ?? business.city}`,
        service: service.name,
        staff: selected.staff.name,
        duration: service.duration,
      },
    });
    setSaving(false);

    if (result.ok) {
      setDone({ staff: selected.staff.name, time: selected.time, code: bookingCode(input) });
      bodyRef.current?.scrollTo(0, 0);
      onBooked?.();
    } else {
      setError(result.message);
      setAtLimit(result.reason === "limit");
      if (result.reason === "taken") {
        setPicked("");
        setReload((value) => value + 1);
      }
    }
  }

  const onTouchStart = (event: TouchEvent) => {
    dragFrom.current = event.touches[0].clientY;
  };
  const onTouchMove = (event: TouchEvent) => {
    if (dragFrom.current !== null) setDrag(Math.max(0, event.touches[0].clientY - dragFrom.current));
  };
  const onTouchEnd = () => {
    dragFrom.current = null;
    if (drag > 90) onClose();
    setDrag(0);
  };

  const colors = {
    "--biz-accent": business.accent.main,
    "--biz-accent-to": business.accent.to,
    "--biz-accent-soft": business.accent.soft,
  } as CSSProperties;

  return (
    <div
      data-testid="explore-sheet"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Escape cierra solo la hoja, no la pantalla de atrás.
        event.stopPropagation();
        onClose();
      }}
      className="theme-light fixed inset-0 z-40 bg-transparent" style={colors}>
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Reservar en ${business.name}`}
        style={{
          transform: drag ? `translateY(${drag}px)` : undefined,
          bottom: viewport?.bottom ?? 0,
          maxHeight: viewport ? viewport.height - 24 : "92dvh",
        }}
        className="absolute inset-x-0 mx-auto flex w-full max-w-[480px] flex-col overflow-hidden rounded-t-3xl bg-white text-[var(--ui-text)] motion-safe:animate-[ui-sheet_0.25s_ease-out]"
      >
        <div
          data-testid="sheet-handle"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          className="shrink-0 touch-none border-b border-[var(--ui-border)] px-4 pb-2 pt-2"
        >
          <span aria-hidden="true" className="mx-auto block h-1 w-10 rounded-full bg-black/20" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="min-w-0 truncate text-lg font-bold">{business.name}</h2>
            <button ref={closeRef} type="button" onClick={onClose} className="min-h-11 shrink-0 text-sm font-semibold underline">
              Cerrar reserva
            </button>
          </div>
        </div>

        {done && service ? (
          <div ref={bodyRef} className="min-h-0 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 text-center">
            <p role="status" className="text-2xl font-bold">
              ¡Tu turno está listo!
            </p>
            <p className="mt-2 break-words">
              {service.name} con {done.staff}
              <br />
              {formatDateLong(date)} a las {done.time}
            </p>
            <p className="mt-2 text-sm text-[var(--ui-muted)]">El negocio va a confirmar tu turno. Código: {done.code}</p>
            {business.example && (
              <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <strong>Reserva de prueba:</strong> este negocio es de ejemplo. Nadie va a atender este turno.
              </p>
            )}
            <button type="button" onClick={onClose} className="ui-btn ui-btn-primary mt-4 w-full">
              Seguir explorando
            </button>
            <Link href="/mis-turnos" className="ui-btn ui-btn-outline mt-3 w-full">
              Ver mis turnos
            </Link>
          </div>
        ) : !service ? (
          <p className="p-4">Este negocio todavía no tiene servicios para reservar.</p>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
            <div ref={bodyRef} className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-3">
              <label className="block">
                <span className="text-sm font-semibold">Servicio</span>
                <select
                  value={service.id}
                  onChange={(event) =>
                    change(() => {
                      setServiceId(Number(event.target.value));
                      setStaffChoice("any");
                    })
                  }
                  className="ui-field mt-1"
                >
                  {services.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {formatPrice(item.price)} · {item.duration}
                    </option>
                  ))}
                </select>
              </label>

              {team.length > 1 && (
                <div role="group" aria-label="Profesional" data-testid="sheet-staff" className="flex gap-2 overflow-x-auto py-1">
                  <button type="button" aria-pressed={staffChoice === "any"} onClick={() => change(() => setStaffChoice("any"))} className={chip}>
                    Cualquiera
                  </button>
                  {team.map((member) => (
                    <button key={member.id} type="button" aria-pressed={staffChoice === member.id} onClick={() => change(() => setStaffChoice(member.id))} className={chip}>
                      {member.name}
                    </button>
                  ))}
                </div>
              )}

              <div role="group" aria-label="Día" data-testid="sheet-days" className="flex gap-2 overflow-x-auto py-1">
                {days.map((day) => (
                  <button key={day} type="button" data-testid="sheet-day" aria-pressed={date === day} onClick={() => change(() => setDate(day))} className={chip}>
                    {dayLabel(day, days[0])}
                  </button>
                ))}
              </div>

              <div role="group" aria-label="Horarios libres">
                {!slots ? (
                  <p role="status" className="text-sm text-[var(--ui-muted)]">
                    Buscando horarios…
                  </p>
                ) : slots.length === 0 ? (
                  <p role="status" className="rounded-xl bg-[var(--biz-accent-soft)] p-3 text-center text-sm">
                    No quedan horarios ese día. Probá con otro.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        data-testid="sheet-time"
                        aria-pressed={picked === slot.time}
                        onClick={() => setPicked(slot.time)}
                        className="min-h-11 rounded-full border border-[var(--ui-border-strong)] font-semibold aria-pressed:border-transparent aria-pressed:bg-[var(--biz-accent)] aria-pressed:text-white"
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selected && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold" data-testid="sheet-summary">
                    {dayLabel(date, days[0])} {selected.time} con {selected.staff.name} · {formatPrice(service.price)} · Seña {formatPrice(service.deposit)}
                  </p>
                  {/* Campo trampa: las personas no lo ven; un envío automático suele llenarlo. */}
                  <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-px w-px overflow-hidden">
                    <input type="text" name={HONEYPOT_FIELD} aria-label="No completar este campo" tabIndex={-1} autoComplete="off" defaultValue="" />
                  </div>
                  <label className="block">
                    <span className="text-sm font-semibold">Tu nombre</span>
                    <input type="text" value={customer} onChange={(event) => {
                      setCustomer(event.target.value);
                      setError("");
                    }} autoComplete="name" maxLength={MAX_PERSON_NAME} className="ui-field mt-1" />
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold">Tu teléfono</span>
                    <input type="tel" value={phone} onChange={(event) => {
                      setPhone(event.target.value);
                      setError("");
                    }} autoComplete="tel" maxLength={MAX_PHONE} placeholder="Ej: 11 2345 6789" className="ui-field mt-1" />
                  </label>
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--biz-accent)]" />
                    Recordar mis datos en este dispositivo
                  </label>
                </div>
              )}
            </div>

            <div className="shrink-0 space-y-2 border-t border-[var(--ui-border)] px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2">
              {error && (
                <p role="alert" className="rounded-xl bg-red-50 p-2 text-sm font-semibold text-red-700">
                  {error}
                </p>
              )}
              {limitLink && (
                <a data-testid="limit-whatsapp" href={limitLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-outline w-full">
                  Escribile por WhatsApp
                </a>
              )}
              <button type="submit" disabled={!selected || saving} className="ui-btn ui-btn-primary w-full disabled:opacity-60">
                {saving && <Spinner />}
                {saving ? "Guardando..." : selected ? "Confirmar reserva" : "Elegí un horario"}
              </button>
              {selected && (
                <p className="text-center text-xs text-[var(--ui-muted)]">
                  Al reservar aceptás los{" "}
                  <Link href="/terminos" target="_blank" className="font-semibold underline">
                    términos
                  </Link>{" "}
                  y la{" "}
                  <Link href="/privacidad" target="_blank" className="font-semibold underline">
                    política de privacidad
                  </Link>
                  .
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
