import type { Metadata } from "next";
import { connection } from "next/server";
import ButtonLink from "../components/ButtonLink";
import SavedList from "../components/SavedList";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import { businesses } from "../../data/businesses";
import { getSiteBusiness } from "../../lib/siteBusiness";
import { getStories } from "../../lib/stories";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
export const metadata: Metadata = {
  title: `Guardados | ${NOMBRE_PLATAFORMA}`,
  description: "Los negocios que guardaste en este dispositivo.",
  // Es una lista de cada persona: no tiene sentido en Google.
  robots: { index: false, follow: true },
};

export default async function SavedPage() {
  await connection();
  const list = await Promise.all(businesses.map(async (item) => (await getSiteBusiness(item.slug)) ?? item));
  const stories = await getStories(list);

  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/explorar" variant="outline" size="sm">
          Explorar
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container py-8 md:py-12">
        <h1 className="ui-section-title">Guardados</h1>
        <SavedList businesses={list} stories={stories} />
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/mis-turnos", label: "Mis turnos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
