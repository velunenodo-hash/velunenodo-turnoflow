// Formato único para mostrar fechas, horas y precios en el panel y en los sitios.
// Las fechas AAAA-MM-DD son LOCALES: se arman con año, mes y día, sin `toISOString` (que usa UTC).

const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
  "septiembre", "octubre", "noviembre", "diciembre"];

function parseLocalDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);

  // "2026-02-31" no existe: Date lo pasaría a marzo.
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

// "2026-11-30" → "Lunes 30 de noviembre". Si es de otro año lo agrega ("... de 2027").
// Si no es una fecha, la devuelve igual.
export function formatDateLong(iso: string) {
  const date = parseLocalDate(iso);
  if (!date) return iso;

  const year = date.getFullYear() === new Date().getFullYear() ? "" : ` de ${date.getFullYear()}`;

  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}${year}`;
}

// "2026-11-30" → "lun 30/11". Si es de otro año lo agrega ("vie 8/1/27").
export function formatDateShort(iso: string) {
  const date = parseLocalDate(iso);
  if (!date) return iso;

  const weekday = WEEKDAYS[date.getDay()].slice(0, 3).toLowerCase();
  const year = date.getFullYear() === new Date().getFullYear() ? "" : `/${String(date.getFullYear()).slice(2)}`;

  return `${weekday} ${date.getDate()}/${date.getMonth() + 1}${year}`;
}

// "2027-12-31" → "31/12/2027", siempre con el año entero (para vencimientos).
export function formatDateNumeric(iso: string) {
  const date = parseLocalDate(iso);
  if (!date) return iso;

  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

// "10:00:00" o "9:00" → "10:00" / "09:00". La base puede devolver las horas con segundos.
export function formatTime(time: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec(time);

  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : time;
}

// 14000 → "$14.000" (punto para los miles, como en Argentina).
export function formatPrice(value: number) {
  const [whole, cents] = String(Math.round(Math.abs(value) * 100) / 100).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ".");

  return `${value < 0 ? "-" : ""}$${grouped}${cents ? `,${cents.padEnd(2, "0")}` : ""}`;
}
