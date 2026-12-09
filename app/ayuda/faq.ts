import { NOMBRE_PLATAFORMA } from "../../lib/marca";
// Preguntas de /ayuda. Solo lo que hoy funciona (ver docs/guia-del-negocio.md, /privacidad y /terminos).
export type Faq = { question: string; answer: string };
export type FaqSection = { id: string; title: string; items: Faq[] };

export const FAQ_SECTIONS: FaqSection[] = [
  {
    id: "cliente",
    title: "Soy cliente",
    items: [
      { question: "¿Cómo reservo un turno?", answer: "Entrá al negocio, elegí el servicio, la profesional, el día y el horario, y dejá tu nombre y tu teléfono." },
      { question: "¿Necesito crear una cuenta?", answer: "No. Para reservar alcanza con tu nombre y tu teléfono." },
      { question: "¿Mi turno queda confirmado al reservar?", answer: "No todavía: queda pendiente hasta que el negocio lo confirme." },
      { question: "¿Dónde veo mis turnos?", answer: "En «Mis turnos», desde el mismo celular o computadora donde reservaste. Si borrás los datos del navegador o cambiás de dispositivo, no los vas a ver. Ante la duda, consultale al negocio." },
      { question: "¿Cómo cambio o cancelo un turno?", answer: "Comunicate con el negocio: el cambio o la cancelación los hace el negocio." },
      { question: "¿Se paga o se deja seña en la página?", answer: "No: esta página no cobra nada. Si hay seña o devolución, se acuerdan con el negocio." },
      { question: "¿Quién ve mi nombre y mi teléfono?", answer: `El negocio donde reservaste. ${NOMBRE_PLATAFORMA} administra el sistema y puede acceder cuando hace falta para mantenerlo. No vendemos tus datos. El detalle está en la política de privacidad.` },
      { question: "¿Cómo pido que borren mis datos?", answer: "Escribinos por WhatsApp y contanos en qué negocio reservaste y con qué nombre y teléfono. Podemos pedirte que confirmes que el teléfono es tuyo." },
    ],
  },
  {
    id: "negocio",
    title: "Tengo un negocio",
    items: [
      { question: "¿Cómo sumo mi negocio?", answer: "Por ahora el alta no es automática: escribinos por WhatsApp y lo vemos juntos." },
      { question: "¿Cuánto cuesta?", answer: "Hoy no se cobra nada. La página de planes es un borrador y los precios se consultan." },
      { question: "¿Cómo ingreso a mi panel?", answer: "Tocá «Soy un negocio» o «Ingresar al panel», escribí tu email y tu clave. Tu cuenta solo ve tu negocio." },
      { question: "Me olvidé la clave, ¿qué hago?", answer: "Todavía no hay un botón para recuperarla: pedísela a quien te dio el alta." },
      { question: "¿Cómo me entero de una reserva nueva?", answer: "El turno aparece en tu panel como pendiente. Conviene mirar el panel varias veces por día y confirmar los turnos." },
      { question: "¿La página le avisa sola a mi cliente?", answer: "No. El panel te deja el mensaje de WhatsApp escrito y vos lo enviás." },
      { question: "¿Puedo cargar turnos que me pidieron por teléfono?", answer: "Sí, con «+ Nuevo turno». Así ese horario deja de ofrecerse en tu página." },
      { question: "¿Qué puedo cambiar de mi página?", answer: "Desde «Editar mi página»: la descripción, el WhatsApp, la dirección y el color. Para lo que no encuentres en el panel, escribinos." },
      { question: "El panel dice «MODO EJEMPLO», ¿qué hago?", answer: "No anotes nada ahí, porque no se guarda. Revisá tu internet y recargá la página. Si sigue, avisanos con una captura del cartel. Nunca mandes tu clave." },
    ],
  },
];
