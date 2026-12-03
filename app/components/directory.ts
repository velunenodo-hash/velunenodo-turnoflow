// Filtros y orden del directorio. Los usan la portada y Explorar, para que muestren lo mismo.
import type { Business } from "../../data/businesses";
import { distanceKm, type Coords } from "../../lib/location";
import type { Ratings } from "../../lib/ratings";

export const ALL = "Todos";
export const ALL_ZONES = "Todas las zonas";

export const SORTS = [
  { value: "destacados", label: "Destacados" },
  { value: "nombre", label: "Nombre (A a Z)" },
  { value: "nuevos", label: "Más nuevos" },
  { value: "calificados", label: "Mejor calificados" },
] as const;

export type Sort = (typeof SORTS)[number]["value"];

// Para que "depilacion" encuentre "Depilación"
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Cómo se escribe un rubro o una zona en la dirección: "Manicura y pedicura" → "manicura-y-pedicura"
export const toParam = (value: string) => normalize(value).replace(/[^a-z0-9]+/g, "-");

export const zoneOf = (business: Business) => business.zona ?? business.city;

// La opción que pide la dirección; si no existe (o no pide ninguna), la de "todos".
const fromParam = (param: string | null, options: string[]) =>
  (param && options.slice(1).find((option) => toParam(option) === toParam(param))) || options[0];

// Primero los destacados, después el resto.
export function orderFeaturedFirst(businesses: Business[], featured: Business[]) {
  const slugs = new Set(featured.map((item) => item.slug));
  return [...featured, ...businesses.filter((item) => !slugs.has(item.slug))];
}

/** Kilómetros desde la persona hasta cada negocio que tiene ubicación cargada. */
export function distancesFrom(businesses: Business[], coords: Coords | null) {
  return new Map(coords ? businesses.flatMap((item) => (item.location ? [[item.slug, distanceKm(coords, item.location)] as const] : [])) : []);
}

/** Lo que pide la dirección (?rubro=&zona=&orden=&q=) aplicado a la lista. */
export function filterDirectory(businesses: Business[], featured: Business[], query: string, coords: Coords | null = null, ratings: Ratings = {}) {
  const params = new URLSearchParams(query);
  const orden = params.get("orden");
  // "Mejor calificados" sin ninguna calificación todavía: queda el orden de siempre.
  const sort: Sort =
    orden === "nombre" || orden === "nuevos" || (orden === "calificados" && Object.keys(ratings).length > 0)
      ? orden
      : "destacados";
  const rubros = [ALL, ...new Set(businesses.map((item) => item.rubro))];
  const zones = [ALL_ZONES, ...new Set(businesses.map(zoneOf))];
  // Un rubro o una zona que no existen en la dirección se ignoran: se ven todos.
  const rubro = fromParam(params.get("rubro"), rubros);
  const zone = fromParam(params.get("zona"), zones);
  const search = normalize((params.get("q") ?? "").trim());

  const matches = orderFeaturedFirst(businesses, featured).filter((item) => {
    if (rubro !== ALL && item.rubro !== rubro) return false;
    if (zone !== ALL_ZONES && zoneOf(item) !== zone) return false;
    if (!search) return true;
    return normalize(
      [
        item.name,
        item.city,
        zoneOf(item),
        item.rubro,
        item.category,
        ...item.categories.flatMap((group) => group.services.map((service) => service.name)),
      ].join(" "),
    ).includes(search);
  });

  if (sort === "nombre") matches.sort((a, b) => a.name.localeCompare(b.name, "es"));
  // "Más nuevos": los de ejemplo no tienen fecha de alta; el último de la lista de datos es el más nuevo.
  if (sort === "nuevos") {
    const position = (item: Business) => businesses.findIndex((other) => other.slug === item.slug);
    matches.sort((a, b) => position(b) - position(a));
  }

  // Por promedio y, a igual promedio, por cantidad; los que no llegan a 3 reseñas, al final de la A a la Z.
  if (sort === "calificados") {
    matches.sort(
      (a, b) =>
        (ratings[b.slug]?.average ?? 0) - (ratings[a.slug]?.average ?? 0) ||
        (ratings[b.slug]?.total ?? 0) - (ratings[a.slug]?.total ?? 0) ||
        a.name.localeCompare(b.name, "es"),
    );
  }

  // "Cerca tuyo" manda sobre lo anterior; los que no tienen ubicación van al final.
  if (coords) {
    const distances = distancesFrom(matches, coords);
    matches.sort((a, b) => (distances.get(a.slug) ?? Infinity) - (distances.get(b.slug) ?? Infinity));
  }

  return { matches, sort, rubros, zones, rubro, zone };
}
