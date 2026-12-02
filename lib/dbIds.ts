// Traduce los ids del sitio (data/businesses.ts) a los ids de Supabase.
// En el sitio, cada negocio repite ids (todos tienen servicio 101, profesional 1...),
// pero en la base el id es único, así que se les suma un prefijo por negocio.
// Glow (negocio 1) conserva sus ids tal cual.

export const BUSINESS_DB_ID: Record<string, number> = {
  glowesthetic: 1,
  "manos-de-seda": 2,
  "calma-masajes": 3,
  "piel-suave": 4,
  "brisa-spa": 5,
  "barberia-don-ciro": 6,
  "tijera-viva": 7,
  "estudio-lima": 8,
  "centro-raiz": 9,
};

export function businessDbId(slug: string): number | undefined {
  return BUSINESS_DB_ID[slug];
}

export function serviceDbId(slug: string, serviceId: number): number {
  const businessId = BUSINESS_DB_ID[slug];
  return businessId === 1 ? serviceId : businessId * 1000 + serviceId;
}

export function staffDbId(slug: string, staffId: number): number {
  const businessId = BUSINESS_DB_ID[slug];
  return businessId === 1 ? staffId : businessId * 100 + staffId;
}
