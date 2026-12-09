import type { Metadata } from "next";
import { getBusinessBySlug } from "../data/businesses";

import { NOMBRE_PLATAFORMA } from "./marca";
// Título propio para cada pantalla de un negocio ("Servicios · Glow Esthetic | Velune Nodo"),
// así quien usa lector de pantalla o varias pestañas sabe siempre dónde está.
export function pageTitle(what: string) {
  return async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const business = getBusinessBySlug((await params).slug);
    return { title: business ? `${what} · ${business.name} | ${NOMBRE_PLATAFORMA}` : `Negocio no encontrado | ${NOMBRE_PLATAFORMA}` };
  };
}
