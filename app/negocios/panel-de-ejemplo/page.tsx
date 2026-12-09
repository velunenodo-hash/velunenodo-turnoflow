import type { Metadata } from "next";
import ButtonLink from "../../components/ButtonLink";
import PanelMockup from "../../components/PanelMockup";
import SiteHeader from "../../components/SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../../lib/marca";
export const metadata: Metadata = {
  title: `Panel de ejemplo | ${NOMBRE_PLATAFORMA}`,
  description: "Así se ve el panel de un negocio, con datos inventados.",
  robots: { index: false },
};

// El panel de verdad pide clave: esta es una vista ilustrada, sin datos de nadie.
export default function ExamplePanelPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/negocios" variant="outline" size="sm">
          Volver
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container pb-16 pt-8">
        <div className="mx-auto max-w-lg">
          <h1 className="ui-section-title">Panel de ejemplo</h1>
          <p className="mt-3 leading-7 text-[var(--ui-muted)]">
            Es un dibujo con datos inventados. En el tuyo ves quién viene, a qué hora y para qué, y confirmás con un toque.
          </p>
          <div className="mt-8">
            <PanelMockup detailed />
          </div>
        </div>
      </main>
    </div>
  );
}
