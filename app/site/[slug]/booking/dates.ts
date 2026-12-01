// Fecha de hoy para la reserva. Se usa solo en el servidor (que en Vercel corre en hora UTC),
// por eso "hoy" se calcula en la zona horaria de Argentina.

// Hoy en Argentina, como AAAA-MM-DD.
export function todayInArgentina() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
