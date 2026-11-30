// Fechas de la reserva. Se usan solo en el servidor (que en Vercel corre en hora UTC),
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

// "2026-12-04" → "Viernes 4 de diciembre de 2026". Si no es una fecha, la devuelve igual.
export function formatBookingDate(iso: string) {
  const value = new Date(`${iso}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(value.getTime())) return iso;

  const text = new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(value).replace(",", "");

  return text.charAt(0).toUpperCase() + text.slice(1);
}
