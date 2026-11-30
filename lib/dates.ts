// Fechas AAAA-MM-DD en la hora LOCAL del navegador.
// Ojo: `toISOString()` usa hora universal (UTC): en Argentina, después de las 21:00 daría el día siguiente.
export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
