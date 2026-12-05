import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getBusinessBySlug } from "../../../data/businesses";

// La dirección se revisa acá, antes del esqueleto de carga (loading.tsx): así lo que no existe sigue
// respondiendo 404 y no una página "cargando" con 200.
export default async function ExploreLayout({ children, params }: { children: ReactNode; params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  if (slug && (slug.length !== 1 || !getBusinessBySlug(slug[0]))) notFound();
  return children;
}
