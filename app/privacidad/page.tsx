import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

// WhatsApp de contacto de TurnoFlow
const WHATSAPP_URL = "https://wa.me/5491157501801?text=Hola%2C%20quiero%20consultar%20por%20mis%20datos%20en%20TurnoFlow";

export const metadata = {
  title: "Política de privacidad | Velune Nodo",
  description: "Qué datos se guardan al reservar un turno, quién los ve y cómo pedir que se borren.",
};

const sections = [
  {
    title: "Qué datos guardamos",
    paragraphs: [
      "Cuando reservás un turno guardamos tu nombre, tu teléfono y los datos del turno: negocio, servicio, profesional, día, horario, precio y estado.",
      "No te pedimos crear una cuenta ni cargar datos de pago.",
    ],
  },
  {
    title: "Negocios guardados",
    paragraphs: [
      "Los negocios que guardás con el corazón quedan solo en tu dispositivo, en este navegador. No los recibimos ni los vemos, y se borran si borrás los datos del navegador.",
    ],
  },
  {
    title: "Tu ubicación",
    paragraphs: [
      "Solo si elegís el orden «Cerca tuyo», tu navegador te pide permiso para usar tu ubicación. Se usa en tu dispositivo para calcular distancias: no se guarda ni se envía a ningún servidor.",
    ],
  },
  {
    title: "Para qué se usan",
    paragraphs: [
      "Para anotar tu turno y para que el negocio pueda confirmarlo, cambiarlo, recordártelo o avisarte por WhatsApp.",
    ],
  },
  {
    title: "Quién puede verlos",
    paragraphs: [
      "Tus datos los ve el negocio donde reservaste, desde su panel con email y clave. Los otros negocios no los ven.",
      "TurnoFlow administra el sistema y puede acceder a la base de datos cuando hace falta para mantenerlo o resolver un problema.",
      "Los datos se guardan y la página funciona con proveedores de tecnología (Supabase para la base de datos y Vercel para el sitio).",
      "En tu página de reserva se muestra qué horarios están ocupados, sin nombres ni teléfonos.",
    ],
  },
  {
    title: "No vendemos tus datos",
    paragraphs: [
      "No vendemos tus datos ni los compartimos con terceros para publicidad.",
      "Si tocás un botón de WhatsApp, la conversación pasa por WhatsApp y se aplican sus propias condiciones.",
    ],
  },
  {
    title: "Cómo pedir que se borren",
    paragraphs: [
      "Escribinos por WhatsApp al contacto de TurnoFlow, contanos en qué negocio reservaste y con qué nombre y teléfono, y pedí que se borren tus datos. Podemos pedirte que confirmes que el teléfono es tuyo.",
      "Por el mismo medio podés pedir ver o corregir tus datos.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand="Velune Nodo">
        <ButtonLink href="/" variant="outline" size="sm">
          Ver negocios
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container py-10 md:py-16">
        <div className="mx-auto max-w-3xl">
          <p role="note" data-testid="legal-draft" className="ui-card p-4 font-semibold">
            Texto base: revisar con un profesional antes de lanzar
          </p>

          <h1 className="ui-section-title mt-8">Política de privacidad</h1>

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
            Pedir que borren mis datos
          </ButtonLink>
        </div>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/negocios", label: "Para negocios" },
          { href: "/terminos", label: "Términos" },
        ]}
      >
        Velune Nodo · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
