// "Abierto ahora": el estado del negocio según los horarios de su personal, con la hora de Argentina
// (no la del dispositivo). Los datos no tienen días de la semana: se toma que se atiende todos los días.
// Este archivo no importa nada del proyecto para que la prueba automática lo use directamente.

export type HoursRange = { start: string; end: string };

const toMinutes = (time: string) => {
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

// "9:00" sin cero adelante: así se dice en voz alta ("abre a las 9:00")
const label = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

/** Minutos desde la medianoche, en Argentina. */
export function minutesInArgentina(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);

  return get("hour") * 60 + get("minute");
}

export type OpenStatus = { open: boolean; text: string };

export function openStatus(ranges: HoursRange[], now: Date = new Date()): OpenStatus | null {
  const valid = ranges.flatMap((range) => {
    const start = toMinutes(range.start);
    const end = toMinutes(range.end);
    return start !== null && end !== null && end > start ? [{ start, end }] : [];
  });
  if (valid.length === 0) return null;

  const current = minutesInArgentina(now);

  // Se une lo que se solapa: abierto hasta que se corta la cadena de horarios que cubren la hora actual.
  const covering = valid.filter((range) => range.start <= current && current < range.end);
  if (covering.length > 0) {
    let closes = Math.max(...covering.map((range) => range.end));
    for (let changed = true; changed; ) {
      changed = false;
      for (const range of valid) {
        if (range.start <= closes && range.end > closes) {
          closes = range.end;
          changed = true;
        }
      }
    }
    return { open: true, text: `Abierto ahora, cierra a las ${label(closes)}` };
  }

  const laterToday = valid.filter((range) => range.start > current).map((range) => range.start);
  if (laterToday.length > 0) return { open: false, text: `Cerrado, abre hoy a las ${label(Math.min(...laterToday))}` };

  return { open: false, text: `Cerrado, abre mañana a las ${label(Math.min(...valid.map((range) => range.start)))}` };
}
