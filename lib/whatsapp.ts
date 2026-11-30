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

// Recordatorio del turno de mañana. Si todavía está pendiente, lo aclara.
export function reminderMessage({ customer, service, date, time, business, status }: AppointmentMessage) {
  const pending = status === "pending" ? " Todavía está pendiente de confirmación." : "";

  return `Hola ${customer}, te recordamos desde ${business} tu turno de ${service} mañana, ${date}, a las ${time}.${pending} Si no podés venir, avisanos. ¡Gracias!`;
}
