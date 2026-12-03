// "Para tus redes": medidas y plantillas de las imágenes que el dueño descarga desde el panel.
export const SOCIAL_FORMATS = {
  publicacion: { width: 1080, height: 1350, label: "Publicación (1080×1350)" },
  historia: { width: 1080, height: 1920, label: "Historia (1080×1920)" },
} as const;

export const SOCIAL_TEMPLATES = {
  color: "Color pleno",
  claro: "Fondo claro",
  servicio: "Servicio destacado",
} as const;

export type SocialFormat = keyof typeof SOCIAL_FORMATS;
export type SocialTemplate = keyof typeof SOCIAL_TEMPLATES;

// Tamaño de letra para que el nombre entre en el ancho: la palabra más larga no se puede cortar.
export function nameFontSize(name: string): number {
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  const byLength = name.length > 40 ? 76 : name.length > 22 ? 96 : 132;
  return Math.max(40, Math.min(byLength, Math.floor(900 / (longest * 0.65))));
}
