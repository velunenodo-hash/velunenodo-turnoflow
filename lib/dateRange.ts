// (Propio, sin importar otros archivos: las pruebas automáticas cargan este módulo directo con Node.)
function toLocalISODate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export type RangePreset = "week" | "month" | "lastMonth";

// Atajos del filtro "Desde / Hasta", según el día de hoy (AAAA-MM-DD).
export function presetRange(preset: RangePreset, today: string): { from: string; to: string } {
  const [year, month, day] = today.split("-").map(Number);

  if (preset === "week") {
    // De lunes a domingo
    const sinceMonday = (new Date(year, month - 1, day).getDay() + 6) % 7;
    return {
      from: toLocalISODate(new Date(year, month - 1, day - sinceMonday)),
      to: toLocalISODate(new Date(year, month - 1, day - sinceMonday + 6)),
    };
  }

  const first = preset === "month" ? month - 1 : month - 2;
  return {
    from: toLocalISODate(new Date(year, first, 1)),
    to: toLocalISODate(new Date(year, first + 1, 0)),
  };
}

// ¿La fecha está dentro del rango? Un extremo vacío no limita.
export function inDateRange(date: string, from: string, to: string): boolean {
  return (!from || date >= from) && (!to || date <= to);
}
