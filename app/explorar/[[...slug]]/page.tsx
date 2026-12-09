import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ExploreScreen from "../../components/ExploreScreen";
import { businesses, getBusinessBySlug, getFeaturedBusinesses } from "../../../data/businesses";
import { getSiteBusiness } from "../../../lib/siteBusiness";
import { getRatings } from "../../../lib/ratings";
import { getStories } from "../../../lib/stories";
import { getBeforeAfter } from "../../../lib/beforeAfter";
import { getExploreReviews } from "../../../lib/exploreReviews";
import { antesYDespuesDeEjemplo, historiasDeEjemplo, resenasDeExplorar, tieneDatosDeEjemplo } from "../../../lib/demo";

import { NOMBRE_PLATAFORMA } from "../../../lib/marca";
type ExplorePageProps = { params: Promise<{ slug?: string[] }> };

const title = `Explorar negocios | ${NOMBRE_PLATAFORMA}`;
const description = "Mirá fotos de negocios de cuidado personal, uno por pantalla, y reservá tu turno online.";

// /explorar o /explorar/<slug>; cualquier otra cosa no existe.
async function startBusiness(params: ExplorePageProps["params"]) {
  const { slug } = await params;
  if (!slug) return undefined;
  const business = slug.length === 1 ? getBusinessBySlug(slug[0]) : undefined;
  if (!business) notFound();
  return business;
}

export async function generateMetadata({ params }: ExplorePageProps): Promise<Metadata> {
  const found = await startBusiness(params);
  const business = found && ((await getSiteBusiness(found.slug)) ?? found);
  if (!business) return { title, description, openGraph: { title, description, type: "website", locale: "es_AR" } };

  const own = `${business.name} | Explorar en ${NOMBRE_PLATAFORMA}`;
  return {
    title: own,
    description: business.description,
    // La vista previa del link: su foto o, si es un dibujo (las redes no los muestran), la tarjeta con su nombre.
    openGraph: {
      title: business.name,
      description: business.description,
      type: "website",
      locale: "es_AR",
      images: [{ url: /\.(jpe?g|png|webp)$/i.test(business.heroImage) ? business.heroImage : `/site/${business.slug}/opengraph-image`, alt: business.name }],
    },
    // Google no tiene que mostrar los negocios de ejemplo como si fueran reales.
    ...(business.example ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ExplorePage({ params }: ExplorePageProps) {
  const start = await startBusiness(params);
  // Los destacados cambian con el día y los horarios del equipo pueden cambiar: se arma en cada visita.
  await connection();
  // Con lo que cargó cada dueño (horarios del equipo, WhatsApp, color), igual que su sitio.
  const list = await Promise.all(businesses.map(async (item) => (await getSiteBusiness(item.slug)) ?? item));

  const [ratings, stories, reviews, pairs] = await Promise.all([getRatings(), getStories(list), getExploreReviews(), getBeforeAfter(list)]);

  // Datos de ejemplo en los negocios de muestra: solo donde no hay nada real (mismo criterio que su sitio).
  for (const business of list.filter(tieneDatosDeEjemplo)) {
    const { slug } = business;
    reviews[slug] ??= resenasDeExplorar(business);
    // Las historias y el par que ya venían en el código (ids "ejemplo-") no cuentan como reales.
    if (!stories[slug]?.some((story) => !story.id.startsWith("ejemplo-"))) stories[slug] = historiasDeEjemplo(business);
    if (!pairs[slug]?.some((pair) => !pair.id.startsWith("ejemplo-"))) pairs[slug] = antesYDespuesDeEjemplo(business);
  }

  return <ExploreScreen businesses={list} featured={getFeaturedBusinesses(new Date(), list, ratings)} ratings={ratings} stories={stories} reviews={reviews} pairs={pairs} startSlug={start?.slug} />;
}
