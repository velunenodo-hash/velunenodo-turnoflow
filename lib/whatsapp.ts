// WhatsApp sin API (gratis): se arma un link https://wa.me/... que abre el chat con el mensaje
// ya escrito. El mensaje no se manda solo: la persona lo revisa y toca "Enviar".
// Este archivo no importa nada para que la prueba automática pueda usarlo directamente.

// Convierte un teléfono argentino escrito de cualquier forma ("11 5555-0000",
// "+54 9 11 5555 0000", "011 15 5555 0000") al formato internacional de WhatsApp
// (5491155550000). Devuelve null si no se puede (por ejemplo, falta el código de área).
export function normalizeArPhone(phone: string): string | null {
  const raw = phone.trim();
  let digits = raw.replace(/\D/g, "");
  let international = raw.startsWith("+");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
    international = true;
  }

  if (digits.startsWith("54") && digits.length >= 12) digits = digits.slice(2);
  else if (international) return null; // número de otro país o incompleto

  // 9 de los celulares en formato internacional y 0 de las llamadas de larga distancia
  if (digits.startsWith("9") && digits.length >= 11) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = digits.slice(1);

  // "15" de los celulares: va después del código de área (11, o de 3 o 4 números)
  if (digits.length === 12) {
    const areaLengths = digits.startsWith("11") ? [2] : [3, 4];
    const areaLength = areaLengths.find((length) => digits.slice(length, length + 2) === "15");
    if (areaLength) digits = digits.slice(0, areaLength) + digits.slice(areaLength + 2);
  }

  // Código de área + número son siempre 10 dígitos; las áreas empiezan con 11, 2 o 3.
  if (!/^(11|2\d|3\d)\d{8}$/.test(digits)) return null;

  return `549${digits}`;
}

export function buildWhatsAppLink(phone: string, message: string): string | null {
  const number = normalizeArPhone(phone);

  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}

export type AppointmentMessage = {
  customer: string;
  service: string;
  date: string; // ya escrita para leer, por ejemplo "martes 1 de diciembre"
  time: string;
  business: string;
  status: "confirmed" | "pending" | "cancelled";
};

export const DEFAULT_CONFIRMATION_TEMPLATE =
  "Hola {nombre}, te escribimos de {negocio}. Tu turno de {servicio} el {fecha} a las {hora} está confirmado. ¡Te esperamos!";

export const DEFAULT_RESCHEDULE_TEMPLATE =
  "Hola {nombre}, te escribimos de {negocio}. Tu turno de {servicio} cambió: ahora es el {fecha} a las {hora}. ¿Te queda bien?";

export const DEFAULT_CANCELLATION_TEMPLATE =
  "Hola {nombre}, te escribimos de {negocio}. Tu turno de {servicio} el {fecha} a las {hora} quedó cancelado. Escribinos si querés elegir otro horario.";

// Reemplaza {nombre}, {hora}... Una variable mal escrita queda a la vista, para que se note en la vista previa.
export function fillTemplate(text: string, values: Record<string, string>) {
  return text.replace(/\{(\p{L}+)\}/gu, (found, name: string) => {
    const key = name.toLowerCase().replace("í", "i");
    return Object.hasOwn(values, key) ? values[key] : found;
  });
}

// El mensaje del negocio (o el original si lo dejó vacío) con los datos del turno.
export function templateMessage(
  { customer, service, date, time, business }: Omit<AppointmentMessage, "status">,
  template: string,
  original: string
) {
  return fillTemplate(template.trim() || original, {
    nombre: customer,
    servicio: service,
    fecha: date,
    hora: time,
    negocio: business,
  });
}

// Aviso a la clienta desde el panel. Cambia según el estado, para no dar por confirmado
// un turno pendiente o cancelado.
export function appointmentMessage({ customer, service, date, time, business, status }: AppointmentMessage) {
  const detail = `${service} el ${date} a las ${time}`;
  const text = {
    confirmed: `Tu turno de ${detail} está confirmado. ¡Te esperamos!`,
    pending: `Recibimos tu pedido de turno de ${detail}. Todavía está pendiente de confirmación.`,
    cancelled: `Tu turno de ${detail} quedó cancelado. Escribinos si querés elegir otro horario.`,
  }[status];

  return `Hola ${customer}, te escribimos de ${business}. ${text}`;
}

// Pedido de reseña después del turno, con el link personal de esa visita.
export function reviewMessage({ customer, business, link }: { customer: string; business: string; link: string }) {
  return `Hola ${customer}, gracias por venir a ${business}. ¿Nos contás cómo te fue? Dejá tu reseña acá (el link vence a los 30 días del turno): ${link}`;
}

export type ReminderDay = "hoy" | "mañana";

export const REMINDER_VARIABLES = ["nombre", "servicio", "dia", "fecha", "hora", "negocio"] as const;

// El mensaje original, escrito con las mismas variables que puede usar el negocio.
export const DEFAULT_REMINDER_TEMPLATE =
  "Hola {nombre}, te recordamos desde {negocio} tu turno de {servicio} {dia}, {fecha}, a las {hora}. Si no podés venir, avisanos. ¡Gracias!";

// Recordatorio de un turno de hoy o de mañana, con el texto del negocio si lo cambió.
// Si el turno todavía está pendiente, lo aclara siempre.
export function reminderMessage(
  { customer, service, date, time, business, status }: AppointmentMessage,
  { template = DEFAULT_REMINDER_TEMPLATE, day = "mañana" }: { template?: string; day?: ReminderDay } = {}
) {
  const values: Record<string, string> = {
    nombre: customer,
    servicio: service,
    dia: day,
    fecha: date,
    hora: time,
    negocio: business,
  };
  const custom = template.trim() && template !== DEFAULT_REMINDER_TEMPLATE;
  const pending = status === "pending" ? " Todavía está pendiente de confirmación." : "";
  // En el mensaje original la aclaración va antes de la despedida; en uno propio, al final.
  const text = custom
    ? template.trim() + pending
    : DEFAULT_REMINDER_TEMPLATE.replace(" Si no podés venir", `${pending} Si no podés venir`);

  return fillTemplate(text, values);
}
