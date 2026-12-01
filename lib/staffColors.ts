// Un color por profesional. Sale de su número, así es siempre el mismo en todas las pantallas.
// Son tonos claros: sobre el fondo oscuro del panel se distinguen bien.
export const STAFF_COLORS = [
  "#fcd34d", // amarillo
  "#38bdf8", // celeste
  "#fb7185", // rosa
  "#4ade80", // verde
  "#c4b5fd", // lila
  "#fb923c", // naranja
  "#2dd4bf", // turquesa
  "#e2e8f0", // gris claro
];

// Los profesionales de un negocio tienen números seguidos: no repiten color hasta el noveno.
export const staffColor = (staffId: number) => STAFF_COLORS[Math.abs(staffId) % STAFF_COLORS.length];
