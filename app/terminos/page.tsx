import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
// WhatsApp de contacto de TurnoFlow
const WHATSAPP_URL = `https://wa.me/5491157501801?text=Hola%2C%20tengo%20una%20consulta%20sobre%20${encodeURIComponent(NOMBRE_PLATAFORMA)}`;

export const metadata = {
  title: `Términos de uso | ${NOMBRE_PLATAFORMA}`,
  description: `Cómo funcionan las reservas de turnos en ${NOMBRE_PLATAFORMA}.`,
};

const sections = [
  {
    title: "Qué es este servicio",
    paragraphs: [
      `${NOMBRE_PLATAFORMA} reúne negocios de cuidado personal y es el sistema con el que esos negocios reciben y ordenan sus turnos.`,
      "Cada servicio lo presta el negocio que elegís, que es quien fija sus precios, horarios y condiciones.",
    ],
  },
  {
    title: "Reservas",
    paragraphs: [
      "Al reservar, el turno queda pendiente hasta que el negocio lo confirme.",
      "Dejá un nombre y un teléfono reales y que sean tuyos, o de alguien que te dio permiso, para que el negocio pueda comunicarse.",
    ],
  },
  {
    title: "Cambios, cancelaciones y pagos",
    paragraphs: [
      "Para cambiar o cancelar un turno, comunicate con el negocio. Si usás «Cancelar» en «Mis turnos», revisá que el aviso por WhatsApp haya salido: quitar el turno de tu lista no alcanza para que el negocio se entere.",
      "Avisá con la mayor anticipación posible. Cada negocio decide su plazo de cancelación: consultalo antes de reservar.",
      "Hoy esta página no cobra nada. Si un negocio te pide una seña, se la pagás directamente a él, por el medio que te indique: es quien decide cuándo se devuelve y quien responde por la devolución. Pedile esa condición antes de pagar.",
      "Esto no reemplaza los derechos que te da la ley como consumidor.",
    ],
  },
  {
    title: "Datos guardados en tu dispositivo",
    paragraphs: [
      "Funciones como negocios guardados, «Mis turnos» o «Recordar mis datos» viven solo en el navegador que usás: si borrás sus datos o cambiás de dispositivo, no las vas a ver. «Mis turnos» es una ayuda para vos y puede no reflejar un cambio que haya hecho el negocio: ante la duda, consultale.",
      "El detalle de lo que se guarda está en la política de privacidad.",
    ],
  },
  {
    title: "Reseñas (cuando estén activas)",
    paragraphs: [
      "Solo se puede reseñar un turno confirmado cuyo horario ya pasó, y una sola vez. Si el negocio lo marcó como «No asistió», o el turno se canceló, no se puede.",
      "Cada turno tiene su propio link para reseñar, que vence 30 días después del turno.",
      "El negocio puede responder y reportar una reseña, pero no puede borrarla ni editarla.",
      "Contá tu experiencia con respeto y sin datos personales, publicidad ni insultos. La plataforma puede ocultar las reseñas que no cumplan esto; una opinión negativa no se oculta por ser negativa.",
      "Para reportar una reseña, usá «Reportar» junto a ella e indicá el motivo. Si no ves ese botón, escribinos al contacto de la plataforma.",
    ],
  },
  {
    title: "Uso correcto",
    paragraphs: [
      "No reserves turnos falsos ni uses la página para molestar o para afectar su funcionamiento. El negocio puede cancelar esos turnos.",
    ],
  },
  {
    title: "Disponibilidad y cambios",
    paragraphs: [
      "Procuramos que la página funcione bien, pero puede haber interrupciones o errores. Si algo cambia en estos términos, se publica en esta misma página.",
    ],
  },
  {
    title: "Contacto",
    paragraphs: [
      `Ante cualquier duda, escribinos por WhatsApp al contacto de ${NOMBRE_PLATAFORMA}.`,
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/" variant="outline" size="sm">
          Ver negocios
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container py-10 md:py-16">
        <div className="mx-auto max-w-3xl">
          <p role="note" data-testid="legal-draft" className="ui-card p-4 font-semibold">
            Borrador, pendiente de revisión legal
          </p>

          <h1 className="ui-section-title mt-8">Términos de uso</h1>

          {sections.map((section) => (
            <section key={section.title} className="mt-8">
              <h2 className="text-xl font-bold">{section.title}</h2>

              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 leading-7 text-[var(--ui-muted)]">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <ButtonLink href={WHATSAPP_URL} className="mt-10 w-full sm:w-auto">
            Escribirnos por WhatsApp
          </ButtonLink>
        </div>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/negocios", label: "Para negocios" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
