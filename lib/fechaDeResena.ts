// Fecha de una reseña, en la zona horaria de Argentina (tarea 287):
// "hoy", "ayer", "hace 3 días", "hace 2 semanas" y, desde los 30 días, la fecha "12/11/2026".
// `dia` devuelve AAAA-MM-DD (para `dateTime`) y `completa` la fecha en palabras (para `title`).

const ZONA = "America/Argentina/Buenos_Aires";
const DIA_MS = 86_400_000;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// El día (AAAA-MM-DD) de un instante, en Argentina.
function diaEnArgentina(time: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(time);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

const aUtc = (dia: string) => Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, Number(dia.slice(8, 10)));

export function fechaDeResena(fecha: string, now = Date.now()): { texto: string; dia: string; completa: string } {
  const time = new Date(fecha).getTime();
  if (Number.isNaN(time)) return { texto: "", dia: "", completa: "" };
  const dia = diaEnArgentina(time);
  const [year, month, day] = dia.split("-");
  const completa = `${Number(day)} de ${MESES[Number(month) - 1]} de ${year}`;
  const dias = Math.max(0, Math.round((aUtc(diaEnArgentina(now)) - aUtc(dia)) / DIA_MS));
  let texto: string;
  if (dias === 0) texto = "hoy";
  else if (dias === 1) texto = "ayer";
  else if (dias <= 6) texto = `hace ${dias} días`;
  else if (dias <= 29) {
    const semanas = Math.floor(dias / 7);
    texto = semanas === 1 ? "hace 1 semana" : `hace ${semanas} semanas`;
  } else texto = `${day}/${month}/${year}`;
  return { texto, dia, completa };
}
