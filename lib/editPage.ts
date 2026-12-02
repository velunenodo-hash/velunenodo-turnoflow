// Reglas del formulario "Editar mi página". Son las mismas que las de la base
// (docs/editar-pagina.md): si el formulario las deja pasar, la base no tiene por qué rechazarlas.
import { ACCENTS, type AccentKey } from "./accents";
import { hasControlChars, hasMarkup } from "./validation";
import { normalizeArPhone } from "./whatsapp";

export const MAX_DESCRIPTION = 500;
export const MAX_ADDRESS = 120;

export const ACCENT_OPTIONS: { key: AccentKey; label: string }[] = [
  { key: "frambuesa", label: "Frambuesa" },
  { key: "coral", label: "Coral" },
  { key: "bosque", label: "Bosque" },
  { key: "terracota", label: "Terracota" },
  { key: "oceano", label: "Océano" },
];

// La clave de color de un acento de archivo (por ejemplo, el del negocio de ejemplo).
export function accentKeyOf(main: string): AccentKey {
  return (Object.keys(ACCENTS) as AccentKey[]).find((key) => ACCENTS[key].main === main) ?? "frambuesa";
}

export type PageForm = { description: string; whatsapp: string; address: string; accent: AccentKey };

export type PageFormErrors = Partial<Record<"description" | "whatsapp" | "address", string>>;

export function validatePageForm(form: PageForm): PageFormErrors {
  const errors: PageFormErrors = {};
  if (form.description.trim().length > MAX_DESCRIPTION) {
    errors.description = `La descripción puede tener hasta ${MAX_DESCRIPTION} letras.`;
  }
  if (!errors.description && (hasMarkup(form.description) || hasControlChars(form.description.replace(/[\n\r\t]/g, " ")))) {
    errors.description = "La descripción no puede tener los signos < ni >.";
  }
  const phone = form.whatsapp.trim();
  if (phone && (!/^\+?[0-9 ()-]{8,25}$/.test(phone) || !normalizeArPhone(phone))) {
    errors.whatsapp = "Escribí un número de WhatsApp con el código de área, por ejemplo 11 5555-0000.";
  }
  if (form.address.trim().length > MAX_ADDRESS) {
    errors.address = `La dirección puede tener hasta ${MAX_ADDRESS} letras.`;
  }
  if (!errors.address && (hasMarkup(form.address) || hasControlChars(form.address))) {
    errors.address = "La dirección no puede tener los signos < ni >.";
  }
  return errors;
}
