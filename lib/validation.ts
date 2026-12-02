// Reglas comunes de los formularios: largos máximos, teléfono y textos sin etiquetas.
// React ya escapa todo lo que muestra; esto evita guardar basura o texto que parezca HTML.
export const MAX_PERSON_NAME = 80;
export const MAX_PHONE = 25;
export const MAX_EMAIL = 120;
export const MAX_PASSWORD = 128;

// Caracteres de control (salvo el salto de línea y la tabulación, que no se usan en estos campos).
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/;

// Texto que parece una etiqueta o que abre una: < o >.
export const hasMarkup = (value: string) => /[<>]/.test(value);

export const hasControlChars = (value: string) => CONTROL_CHARS.test(value);

// Quita caracteres de control y espacios de más.
export const cleanText = (value: string) => value.replace(new RegExp(CONTROL_CHARS, "g"), "").replace(/\s+/g, " ").trim();

// Devuelve el aviso en español, o null si el nombre está bien. `noun` es "tu nombre", "el nombre del cliente"...
export function validatePersonName(value: string, noun = "tu nombre"): string | null {
  const name = value.trim();
  if (name.length < 2) return `Escribí ${noun}.`;
  if (name.length > MAX_PERSON_NAME) return `Escribí ${noun} con hasta ${MAX_PERSON_NAME} letras.`;
  if (hasMarkup(name) || hasControlChars(name)) return `Escribí ${noun} sin los signos < ni >.`;
  return null;
}

// Un teléfono con al menos 8 números y solo los signos de siempre (+, espacios, paréntesis y guiones).
export function validatePhoneNumber(value: string): string | null {
  const phone = value.trim();
  const digits = phone.replace(/\D/g, "").length;
  if (phone.length > MAX_PHONE || digits > 15) return "Escribí un teléfono válido (con código de área, sin letras).";
  if (digits < 8 || !/^\+?[0-9 ()-]+$/.test(phone)) return "Escribí un teléfono válido (con código de área, sin letras).";
  return null;
}
