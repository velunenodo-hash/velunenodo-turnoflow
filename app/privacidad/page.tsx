import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
// WhatsApp de contacto de TurnoFlow
const WHATSAPP_URL = `https://wa.me/5491157501801?text=Hola%2C%20quiero%20consultar%20por%20mis%20datos%20en%20${encodeURIComponent(NOMBRE_PLATAFORMA)}`;

export const metadata = {
  title: `Política de privacidad | ${NOMBRE_PLATAFORMA}`,
  description: "Qué datos se guardan al reservar un turno, quién los ve y cómo pedir que se borren.",
};

const sections = [
  {
    title: "Qué datos guardamos al reservar",
    paragraphs: [
      "Cuando reservás un turno guardamos en el sistema tu nombre, tu teléfono y los datos del turno: negocio, servicio, profesional, día, horario, precio y estado.",
      "Para reservar no hace falta crear una cuenta ni cargar datos de pago.",
    ],
  },
  {
    title: "Qué queda guardado solo en tu dispositivo",
    paragraphs: [
      "Algunas cosas se guardan en el navegador que estás usando, para que la página te resulte más cómoda. Esto no son cookies de publicidad:",
      "Negocios guardados: los que marcás con el corazón, para mostrarte tu lista.",
      "Mis turnos: el negocio, servicio, profesional, día y horario de las reservas que hiciste desde este dispositivo, sin tu nombre ni tu teléfono, para que puedas volver a verlas.",
      "Tus datos para la próxima reserva: tu nombre y teléfono, solo si tildás «Recordar mis datos en este dispositivo». Si lo destildás, se borran.",
      "Control de reservas repetidas: cuántas reservas se hicieron en el día con un número de teléfono (el número queda anotado en este navegador), para frenar envíos automáticos o por error.",
      "Preferencias: el modo claro u oscuro, si apagaste la vibración en Explorar y la última búsqueda en la lista de negocios (esta se borra al cerrar la pestaña).",
      "Archivos de la página: imágenes, estilos y la pantalla «Sin conexión», para que cargue más rápido. No se guardan turnos ni datos personales.",
      "Podés borrar todo esto desde la configuración de tu navegador, borrando los datos de este sitio. Si usás un dispositivo compartido, no tildes «Recordar mis datos»: otra persona podría verlos.",
    ],
  },
  {
    title: "Si tenés un negocio",
    paragraphs: [
      "Para el panel guardamos el email y la clave de tu cuenta (la clave queda cifrada), y los datos de tu negocio: descripción, dirección, WhatsApp, color, servicios, personal y horarios.",
      "El navegador recuerda tu sesión hasta que tocás «Cerrar sesión», y tus preferencias del panel: filtros, textos de los mensajes, avisos y primeros pasos.",
    ],
  },
  {
    title: "Reseñas (cuando estén activas)",
    paragraphs: [
      "Para dejar o reportar una reseña vas a ingresar con tu email y un código que te llega ahí. Guardamos tu email para saber que sos una persona real y evitar reseñas repetidas: no se publica y el negocio no lo ve.",
      "Con la reseña guardamos la calificación, el comentario si escribís uno, la fecha, el nombre del servicio y tu nombre con la inicial del apellido (por ejemplo, «Camila P.»), armado con el nombre con el que reservaste. La reseña es pública.",
      "Si reportás una reseña, guardamos el motivo y quién lo envió. Los reportes los ve quien administra la plataforma.",
      "Para pedir que se borre tu reseña o tu email, usá el contacto de abajo.",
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
      `${NOMBRE_PLATAFORMA} administra el sistema y puede acceder a la base de datos cuando hace falta para mantenerlo o resolver un problema.`,
      "Los datos se guardan y la página funciona con proveedores de tecnología: Supabase (base de datos e ingreso de los negocios) y Vercel (publicación del sitio). Como cualquier servicio web, pueden registrar datos técnicos de cada visita, como la dirección IP y el tipo de navegador.",
      "En tu página de reserva se muestra qué horarios están ocupados, sin nombres ni teléfonos.",
    ],
  },
  {
    title: "Cuánto tiempo se guardan",
    paragraphs: [
      "Hoy los turnos no se borran solos: quedan guardados para el historial del negocio hasta que pidas que se borren o el negocio deje la plataforma. El plazo definitivo está pendiente de la revisión legal.",
      "Lo que está en tu navegador queda hasta que lo borres.",
    ],
  },
  {
    title: "No vendemos tus datos",
    paragraphs: [
      "No vendemos tus datos ni los compartimos con terceros para publicidad.",
      "Si tocás un botón de WhatsApp, de compartir, de mapa o de calendario, se abre esa aplicación o servicio y se aplican sus propias condiciones. La página no manda mensajes sola.",
    ],
  },
  {
    title: "Cómo pedir que se borren",
    paragraphs: [
      `Escribinos por WhatsApp al contacto de ${NOMBRE_PLATAFORMA}, contanos en qué negocio reservaste y con qué nombre y teléfono, y pedí que se borren tus datos. Podemos pedirte que confirmes que el teléfono es tuyo.`,
      "Por el mismo medio podés pedir ver o corregir tus datos.",
    ],
  },
];

export default function PrivacyPage() {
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
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
