// "Estudio Lima" → "EL". Es el logo mientras el negocio no tenga uno propio.
export const initials = (name: string) =>
  name.split(/\s+/).filter((word) => word.length > 2).slice(0, 2).map((word) => word[0].toUpperCase()).join("") || name[0];
