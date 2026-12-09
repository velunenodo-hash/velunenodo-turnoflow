// Páginas por rubro y barrio (para buscadores). Todo sale de la lista de negocios: una página existe
// solo si tiene al menos un negocio.
import { businesses, type Business } from "../data/businesses";

import { NOMBRE_PLATAFORMA } from "./marca";
// "Núñez" → "nunez"; "Manicura y pedicura" → "manicura-y-pedicura"
export const toPathPart = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const zoneOf = (business: Business) => business.zona ?? business.city;

// Cómo se nombra cada rubro en un título. Uno nuevo sin nombre propio usa el rubro tal cual.
const RUBRO_TITLES: Record<string, string> = {
  "Estética": "Centros de estética",
  "Manicura y pedicura": "Manicura y pedicura",
  "Masajes": "Masajes",
  "Depilación": "Depilación",
  "Spa": "Spas",
  "Barbería": "Barberías",
  "Peluquería": "Peluquerías",
};
export const rubroTitle = (rubro: string) => RUBRO_TITLES[rubro] ?? rubro;

export type Landing = {
  path: string;
  heading: string;
  description: string;
  intro: string;
  list: Business[];
  related: { href: string; label: string }[];
  /** Solo negocios de muestra: la página existe pero no se le ofrece a los buscadores. */
  onlyExamples: boolean;
};

const unique = (values: string[]) => [...new Set(values)];
const rubroPath = (rubro: string) => `/rubro/${toPathPart(rubro)}`;
const zonePath = (zone: string) => `/zona/${toPathPart(zone)}`;
const comboPath = (rubro: string, zone: string) => `/${toPathPart(rubro)}/${toPathPart(zone)}`;

function landing(data: Omit<Landing, "onlyExamples">): Landing {
  return { ...data, onlyExamples: data.list.every((business) => business.example) };
}

export function getRubroLanding(part: string, all: Business[] = businesses): Landing | null {
  const list = all.filter((business) => toPathPart(business.rubro) === part);
  if (!list.length) return null;
  const { rubro } = list[0];
  const zones = unique(list.map(zoneOf));
  const name = rubroTitle(rubro);

  return landing({
    path: rubroPath(rubro),
    heading: `${name}: turnos online`,
    description: `${name} en ${zones.join(", ")}. Mirá servicios y precios y reservá tu turno online.`,
    intro: `Estos son los negocios de ${rubro.toLowerCase()} en ${NOMBRE_PLATAFORMA}. Entrá a cada uno para ver sus servicios, precios y horarios libres.`,
    list,
    related: [
      ...zones.map((zone) => ({ href: comboPath(rubro, zone), label: `${name} en ${zone}` })),
      ...unique(all.map((business) => business.rubro))
        .filter((other) => other !== rubro)
        .map((other) => ({ href: rubroPath(other), label: rubroTitle(other) })),
    ],
  });
}

export function getZoneLanding(part: string, all: Business[] = businesses): Landing | null {
  const list = all.filter((business) => toPathPart(zoneOf(business)) === part);
  if (!list.length) return null;
  const zone = zoneOf(list[0]);
  const rubros = unique(list.map((business) => business.rubro));

  return landing({
    path: zonePath(zone),
    heading: `Cuidado personal en ${zone}`,
    description: `${rubros.map(rubroTitle).join(", ")} en ${zone}. Reservá tu turno online.`,
    intro: `¿Estás por ${zone}? Elegí un negocio del barrio, mirá qué ofrece y reservá sin esperar respuesta.`,
    list,
    related: [
      ...rubros.map((rubro) => ({ href: comboPath(rubro, zone), label: `${rubroTitle(rubro)} en ${zone}` })),
      ...unique(all.map(zoneOf))
        .filter((other) => other !== zone)
        .map((other) => ({ href: zonePath(other), label: `Barrio ${other}` })),
    ],
  });
}

export function getComboLanding(rubroPart: string, zonePart: string, all: Business[] = businesses): Landing | null {
  const list = all.filter(
    (business) => toPathPart(business.rubro) === rubroPart && toPathPart(zoneOf(business)) === zonePart,
  );
  if (!list.length) return null;
  const { rubro } = list[0];
  const zone = zoneOf(list[0]);
  const heading = `${rubroTitle(rubro)} en ${zone}`;

  return landing({
    path: comboPath(rubro, zone),
    heading,
    description: `${heading}: ${list.map((business) => business.name).join(", ")}. Servicios, precios y turnos online.`,
    intro: `Para reservar ${rubro.toLowerCase()} en ${zone}, entrá a un negocio, elegí el servicio y el horario que te quede bien.`,
    list,
    related: [
      { href: rubroPath(rubro), label: `${rubroTitle(rubro)} en todos los barrios` },
      { href: zonePath(zone), label: `Todo en ${zone}` },
    ],
  });
}

// Direcciones que se le ofrecen a los buscadores (sitemap): solo con algún negocio real.
export function landingPaths(all: Business[] = businesses): string[] {
  const real = all.filter((business) => !business.example);
  return unique(
    real.flatMap((business) => [
      rubroPath(business.rubro),
      zonePath(zoneOf(business)),
      comboPath(business.rubro, zoneOf(business)),
    ]),
  );
}
