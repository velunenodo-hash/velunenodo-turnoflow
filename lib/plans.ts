// Única fuente de los límites y funciones de cada plan (propuesta de docs/planes-y-precios.md y
// docs/planes-sql.md). El tope que de verdad se aplica vive en la base (tabla plan_limits).
export const FREE_MONTHLY_BOOKINGS = 50;

export type PlanRow = { feature: string; free: string; paid: string };

export const PLAN_ROWS: PlanRow[] = [
  { feature: "Turnos por mes", free: `Hasta ${FREE_MONTHLY_BOOKINGS}`, paid: "Sin límite" },
  { feature: "Profesionales", free: "A definir", paid: "A definir" },
  { feature: "Estadísticas", free: "No incluidas", paid: "Incluidas" },
  { feature: "Descargar turnos (CSV)", free: "No incluido", paid: "Incluido" },
  { feature: "Vista de la semana", free: "No incluida", paid: "Incluida" },
  { feature: "Marca en tu sitio", free: "Dice «Hecho con Velune Nodo»", paid: "Sin la marca" },
  { feature: "Recordatorios automáticos", free: "No incluidos", paid: "Próximamente" },
];
