// El turno reservado para guardar en el calendario (archivo .ics, lo abren Google Calendar,
// el calendario del iPhone, Outlook, etc.) y para compartirlo por WhatsApp. Todo se arma en el
// navegador. Este archivo no importa nada para que la prueba automática pueda usarlo directamente.

export type BookedAppointment = {
  business: string;
  city: string; // barrio del negocio
  address?: string; // calle y número, si el negocio los cargó
  service: string;
  staff: string;
  date: string; // AAAA-MM-DD
  time: string; // HH:MM
  duration: string; // como figura en el servicio: "1 h 30 min", "45 min"
};

const PENDING = "Pendiente de que el negocio lo confirme.";

function durationToMinutes(duration: string) {
  const hours = Number(duration.match(/(\d+)\s*h/)?.[1] ?? 0);
  const minutes = Number(duration.match(/(\d+)\s*min/)?.[1] ?? 0);

  return hours * 60 + minutes || 60;
}

const ZONE = "America/Argentina/Buenos_Aires";
// Argentina no cambia la hora: una sola regla, siempre -03:00.
const ZONE_BLOCK = [
  "BEGIN:VTIMEZONE",
  `TZID:${ZONE}`,
  "BEGIN:STANDARD",
  "DTSTART:19700101T000000",
  "TZOFFSETFROM:-0300",
  "TZOFFSETTO:-0300",
  "TZNAME:-03",
  "END:STANDARD",
  "END:VTIMEZONE",
];

// "2026-12-04" + "10:00" + 90 → "20261204T113000". Es la hora del reloj del negocio (la zona se
// indica aparte, con TZID). Las cuentas se hacen en UTC solo para que
// la zona del navegador (o un cambio de horario) no las corra.
function localStamp(date: string, time: string, addMinutes = 0) {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const moment = new Date(Date.UTC(year, month - 1, day, hours, minutes + addMinutes));
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${moment.getUTCFullYear()}${pad(moment.getUTCMonth() + 1)}${pad(moment.getUTCDate())}T${pad(moment.getUTCHours())}${pad(moment.getUTCMinutes())}00`;
}

// En los textos de un .ics la barra, el punto y coma, la coma y el salto de línea van escapados.
function escapeText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

// Las líneas largas se cortan (75 bytes como máximo) y siguen en la de abajo, con un espacio adelante.
function foldLine(line: string) {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";

  for (const char of line) {
    if (encoder.encode(current + char).length > 75) {
      parts.push(current);
      current = " ";
    }
    current += char;
  }

  return [...parts, current].join("\r\n");
}

/** Contenido del archivo .ics: el turno, con un aviso 1 hora antes. */
export function buildIcs(appointment: BookedAppointment, uid: string, now: Date = new Date()) {
  const { business, city, address, service, staff, date, time, duration } = appointment;
  const title = `${service} en ${business}`;
  // El momento en que se creó el archivo; el formato pide que este dato (y solo este) vaya en UTC.
  const createdAt = `${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TurnoFlow//Reservas//ES",
    "CALSCALE:GREGORIAN",
    ...ZONE_BLOCK,
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${createdAt}`,
    `DTSTART;TZID=${ZONE}:${localStamp(date, time)}`,
    `DTEND;TZID=${ZONE}:${localStamp(date, time, durationToMinutes(duration))}`,
    `SUMMARY:${escapeText(title)}`,
    `LOCATION:${escapeText([business, address, city].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${escapeText(`${title}, con ${staff}.\n${PENDING}`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(title)}`,
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(foldLine)
    .join("\r\n") + "\r\n";
}

/**
 * Link para agregar el turno a Google Calendar (se abre con los datos cargados). Usa la misma hora
 * del reloj del negocio y la zona de Argentina, igual que el .ics, y tampoco lleva datos personales.
 */
export function googleCalendarLink(appointment: BookedAppointment) {
  const { business, city, address, service, staff, date, time, duration } = appointment;
  const title = `${service} en ${business}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${localStamp(date, time)}/${localStamp(date, time, durationToMinutes(duration))}`,
    ctz: ZONE,
    details: `${title}, con ${staff}.\n${PENDING}`,
    location: [business, address, city].filter(Boolean).join(", "),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Descarga el .ics desde el navegador, sin pasar por ningún servidor. */
export function downloadIcs(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Algunos navegadores empiezan la descarga un instante después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Link de WhatsApp para compartir el turno. Va sin número: WhatsApp deja elegir a quién mandarlo
 * (para escribirle a un número fijo está `lib/whatsapp.ts`). No lleva nombre ni teléfono.
 */
export function shareAppointmentLink({ business, city, service, staff, time }: BookedAppointment, dateLabel: string) {
  const message = `Mi turno en ${business} (${city}): ${service} con ${staff}, ${dateLabel.toLowerCase()} a las ${time}. ${PENDING}`;

  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
