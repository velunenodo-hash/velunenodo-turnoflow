// Datos estructurados (JSON-LD, schema.org) de un negocio, para buscadores. Se arman solo con datos
// que el negocio tiene cargados. Sin imports del proyecto, para que la prueba automática lo use directo.

type LdBusiness = {
  slug: string;
  name: string;
  description: string;
  city: string;
  rubro?: string;
  heroImage?: string;
  zona?: string;
  address?: string;
  whatsapp?: string;
  instagram?: string;
  staff: { workingHours: { start: string; end: string } }[];
  categories: { name: string; services: { name: string; price: number; duration: string }[] }[];
};

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Los números de ejemplo (+54 9 11 0000-000X) son de relleno: no se publican como teléfono del negocio.
const isPlaceholderPhone = (phone: string) => /0000-?000\d$/.test(phone.replace(/\s/g, ""));

const hhmm = (time: string) => /^(\d{1,2}):(\d{2})/.exec(time)?.slice(1).map((part) => part.padStart(2, "0")).join(":") ?? null;

export function buildLocalBusinessJsonLd(business: LdBusiness, siteUrl: string, instagramLink?: string | null, rating?: { average: number; total: number }) {
  const phone = business.whatsapp && !isPlaceholderPhone(business.whatsapp) ? business.whatsapp : null;

  // Horario del negocio = desde que abre el primero hasta que cierra la última. Los datos no tienen
  // días de la semana: se informa el mismo horario todos los días, igual que en la página.
  const starts = business.staff.flatMap((member) => hhmm(member.workingHours.start) ?? []);
  const ends = business.staff.flatMap((member) => hhmm(member.workingHours.end) ?? []);
  const opens = starts.length ? [...starts].sort()[0] : null;
  const closes = ends.length ? [...ends].sort().at(-1)! : null;

  const services = business.categories.flatMap((category) =>
    category.services.map((service) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name: service.name, category: category.name },
      price: String(service.price),
      priceCurrency: "ARS",
    })),
  );

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description: business.description,
    url: `${siteUrl}/site/${business.slug}`,
    ...(business.rubro ? { keywords: business.rubro } : {}),
    ...(business.heroImage ? { image: new URL(business.heroImage, siteUrl).href } : {}),
    // Solo si hay reseñas publicadas suficientes para mostrar el promedio en la página.
    ...(rating
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.average, reviewCount: rating.total, bestRating: 5, worstRating: 1 } }
      : {}),
    address: {
      "@type": "PostalAddress",
      ...(business.address ? { streetAddress: business.address } : {}),
      addressLocality: business.zona ?? business.city,
      addressCountry: "AR",
    },
    ...(phone ? { telephone: phone } : {}),
    ...(opens && closes && closes > opens
      ? { openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS, opens, closes }] }
      : {}),
    ...(services.length ? { makesOffer: services } : {}),
    ...(instagramLink ? { sameAs: [instagramLink] } : {}),
  };
}

/** JSON listo para ir dentro de <script>: ningún texto puede cerrar la etiqueta ni romper el script. */
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
