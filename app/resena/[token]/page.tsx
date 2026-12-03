import type { Metadata } from "next";
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import ReviewFlow from "./ReviewFlow";

export const metadata: Metadata = {
  title: "Dejá tu reseña | Velune Nodo",
  description: "Contá cómo te fue en tu turno.",
  robots: { index: false, follow: false },
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand="Velune Nodo" />
      <main className="ui-container pb-16 pt-10 md:pt-16">
        <div className="mx-auto max-w-xl">
          <p className="ui-eyebrow">Tu opinión</p>
          <h1 className="ui-hero-title mt-4 text-4xl md:text-5xl">¿Cómo te fue?</h1>
          <ReviewFlow token={token} />
        </div>
      </main>
      <SiteFooter
        links={[
          { href: "/", label: "Inicio" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        Velune Nodo · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
