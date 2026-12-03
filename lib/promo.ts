// Promoción de un negocio: un texto corto que se muestra hasta su último día (hora de Argentina) y
// después desaparece sola.
export type Promo = {
  /** Texto corto (hasta 60 caracteres) */
  text: string;
  /** Último día en que vale, "AAAA-MM-DD" */
  until: string;
};

const argentinaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" });

/** La promo si todavía vale; si venció, no está o está mal cargada, undefined. */
export function activePromo(promo: Promo | undefined, now = new Date()): Promo | undefined {
  if (!promo?.text.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(promo.until)) return undefined;
  return argentinaDay.format(now) <= promo.until ? promo : undefined;
}
