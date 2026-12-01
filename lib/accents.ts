// Colores que puede elegir un negocio. Es una lista cerrada para que el texto blanco encima
// siempre se lea (contraste 4.5:1 o más). Los valores coinciden con la regla
// `businesses_accent_valido` de la base (docs/editar-pagina.md): sumar un color es agregarlo
// acá y en esa regla.
export type Accent = { main: string; to: string; soft: string };

export const ACCENTS = {
  frambuesa: { main: "#9d174d", to: "#7e22ce", soft: "#fce7f3" },
  coral: { main: "#be123c", to: "#a21caf", soft: "#ffe4e6" },
  bosque: { main: "#115e59", to: "#0f766e", soft: "#ccfbf1" },
  terracota: { main: "#9a3412", to: "#b45309", soft: "#ffedd5" },
  oceano: { main: "#1d4ed8", to: "#0e7490", soft: "#dbeafe" },
} as const satisfies Record<string, Accent>;

export type AccentKey = keyof typeof ACCENTS;

export function accentFromKey(key: unknown): Accent | undefined {
  return typeof key === "string" && Object.hasOwn(ACCENTS, key) ? ACCENTS[key as AccentKey] : undefined;
}
