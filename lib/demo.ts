// Datos de ejemplo (ficticios) para los negocios de muestra: reseñas, historias y antes y después.
// Viven solo en el código: no se cargan en la base, no van a Google ni a las estadísticas, y si un
// negocio tiene datos reales se muestran solo esos.
// PARA APAGARLOS: cambiar DATOS_EJEMPLO_ACTIVADOS a `false`. (La variable de entorno solo la usa la
// prueba automática, para revisar los dos estados.)
import { getAllServices, type Business } from "../data/businesses";
import type { Appointment } from "../data/appointments";
import type { BeforeAfterPair } from "./beforeAfter";
import { toLocalISODate } from "./dates";
import type { Review } from "./reviews";
import type { Story } from "./stories";

export const DATOS_EJEMPLO_ACTIVADOS: boolean = true && process.env.NEXT_PUBLIC_DATOS_EJEMPLO !== "off";

export const SLUGS_DE_MUESTRA = [
  "glowesthetic",
  "manos-de-seda",
  "calma-masajes",
  "piel-suave",
  "brisa-spa",
  "barberia-don-ciro",
  "tijera-viva",
  "estudio-lima",
  "centro-raiz",
];

export const tieneDatosDeEjemplo = (business: Business) =>
  DATOS_EJEMPLO_ACTIVADOS && business.example && SLUGS_DE_MUESTRA.includes(business.slug);

// [puntaje, nombre inventado, comentario, respuesta del negocio]
const OPINIONES: [number, string, string, string?][] = [
  [5, "Lucía M.", "Me encantó cómo quedó. Puntuales y re amables.", "¡Gracias, Lucía! Te esperamos pronto."],
  [5, "Martín R.", "Reservé desde el celu en dos minutos y me atendieron a horario."],
  [4, "Carla S.", "Muy buena atención. Tuve que esperar un ratito, pero valió la pena."],
  [5, "Julieta P.", "El lugar está impecable y te explican todo con paciencia.", "Qué lindo leerte, Julieta. ¡Gracias!"],
  [3, "Nicolás F.", "El resultado bien, aunque el turno arrancó bastante tarde.", "Tenés razón, Nicolás. Ya ajustamos los horarios para que no vuelva a pasar."],
  [5, "Florencia D.", "Ya fui tres veces y siempre salgo feliz. Súper recomendable."],
  [4, "Diego A.", "Buen precio y buen trabajo. Volvería."],
  [5, "Agustina V.", "Me asesoraron re bien con lo que me convenía."],
  [4, "Romina L.", "Todo prolijo. Me hubiera gustado un poco más de música tranqui."],
  [5, "Sebastián G.", "Un diez. Se nota que les gusta lo que hacen.", "¡Gracias por la buena onda!"],
];

const DIA = 86_400_000;

/** De 4 a 10 reseñas por negocio, siempre las mismas (de la más nueva a la más vieja). Las dos últimas son
 *  de hace 40 días y de hace más de un año, para ver la fecha completa (tarea 287). */
export function resenasDeEjemplo(business: Business, now = Date.now()): Review[] {
  if (!tieneDatosDeEjemplo(business)) return [];
  const position = SLUGS_DE_MUESTRA.indexOf(business.slug);
  const services = getAllServices(business);
  const total = 4 + ((position * 3) % 7);
  return Array.from({ length: total }, (_, index) => {
    const [rating, displayName, comment, reply] = OPINIONES[(position + index) % OPINIONES.length];
    return {
      // Negativos: no chocan nunca con los de la base.
      id: -(position * 100 + index + 1),
      displayName,
      serviceName: services.length ? services[(index * 2 + position) % services.length].name : null,
      rating,
      comment,
      reply: reply ?? null,
      createdAt: new Date(now - (index === total - 1 ? 400 + position : index === total - 2 ? Math.max(40, 3 + index * 8) : 3 + index * 8) * DIA).toISOString(),
    };
  });
}

// Dibujos propios armados acá mismo: nada de fotos de terceros ni de personas.
function dibujo(color: string, other: string, title: string, shapes: number) {
  const circles = Array.from(
    { length: shapes },
    (_, i) => `<circle cx="${80 + ((i * 137) % 240)}" cy="${110 + ((i * 89) % 260)}" r="${26 + ((i * 17) % 40)}" fill="#fff" opacity="${0.18 + (i % 3) * 0.14}"/>`,
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${other}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/>${circles}<text x="200" y="440" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="700" fill="#fff">${title}</text><text x="200" y="472" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#fff">Ejemplo</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function historiasDeEjemplo(business: Business, now = Date.now()): Story[] {
  if (!tieneDatosDeEjemplo(business)) return [];
  const { main, to } = business.accent;
  return ["Así quedó el trabajo de hoy", "Quedan turnos para esta semana", "Novedades del mes"].map((caption, index) => ({
    id: `demo-${business.slug}-${index}`,
    url: dibujo(index % 2 ? to : main, index % 2 ? main : to, business.rubro, 4 + index * 3),
    caption: `Ejemplo: ${caption}`,
    expiresAt: now + DIA,
  }));
}

export function antesYDespuesDeEjemplo(business: Business): BeforeAfterPair[] {
  if (!tieneDatosDeEjemplo(business)) return [];
  const { main, to } = business.accent;
  return ["Primer trabajo", "Segundo trabajo"].map((name, index) => ({
    id: `demo-${business.slug}-${index}`,
    before: dibujo("#6b7280", "#374151", "Antes", 3 + index),
    after: dibujo(index ? to : main, index ? main : to, "Después", 9 + index),
    title: `Ejemplo: ${name.toLowerCase()} (dibujo)`,
  }));
}

// ── Panel en "Modo ejemplo" (cuando no se puede usar la base) ──
const CLIENTES = ["Sofía Rey", "Julián Costa", "Marina Ledo", "Pablo Ibáñez", "Abril Soto", "Nahuel Prieto", "Celeste Arias", "Iván Molina", "Lara Quiroga", "Bruno Funes", "Olivia Paz", "Gonzalo Riera"];

// Turnos por día: sube los viernes y sábados y baja los lunes, para que el gráfico tenga altibajos.
const POR_DIA_SEMANA = [0, 2, 3, 4, 4, 6, 7];

const minutos = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * Turnos inventados de los últimos 30 días, de hoy y de la semana que viene, en distintos estados.
 * Respeta los que ya había (`base`): no pisa horarios de la misma persona.
 */
export function turnosDeEjemplo(
  base: Appointment[],
  services: { id: number; duration: number }[],
  staff: { id: number; services: number[]; workingHours: { start: string; end: string } }[],
  now = new Date(),
): Appointment[] {
  if (!services.length || !staff.length) return base;
  const durationOf = (id: number) => services.find((service) => service.id === id)?.duration || 60;
  const list = [...base];
  let id = Math.max(0, ...base.map((item) => item.id));
  let turn = 0;

  for (let offset = -30; offset <= 7; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const date = toLocalISODate(day);
    const wanted = offset === 0 ? 5 : Math.max(0, POR_DIA_SEMANA[day.getDay()] + (((offset + 30) * 7) % 3) - 1);

    for (let index = 0, added = 0; index < wanted * 4 && added < wanted; index++) {
      const member = staff[(index + offset + 30) % staff.length];
      const offered = services.filter((service) => member.services.includes(service.id));
      const service = (offered.length ? offered : services)[(index + turn) % (offered.length || services.length)];
      const start = minutos(member.workingHours.start || "09:00") + ((index * 3) % 8) * 60;
      const end = start + durationOf(service.id);
      const busy = list.some(
        (item) =>
          item.date === date &&
          item.staffId === member.id &&
          start < minutos(item.time) + durationOf(item.serviceId) &&
          end > minutos(item.time),
      );
      if (busy || end > minutos(member.workingHours.end || "19:00")) continue;

      turn++;
      added++;
      list.push({
        id: ++id,
        customer: CLIENTES[turn % CLIENTES.length],
        customerPhone: `+54 9 11 0000-${String(1000 + turn).slice(-4)}`,
        serviceId: service.id,
        staffId: member.id,
        date,
        time: `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`,
        status: turn % 9 === 0 ? "cancelled" : offset >= 0 && turn % 4 === 0 ? "pending" : "confirmed",
      });
    }
  }
  return list;
}

/** Las reseñas que flotan en el Explorar: las buenas de ejemplo, con el nombre de pila (como las reales). */
export function resenasDeExplorar(business: Business, now = Date.now()) {
  return resenasDeEjemplo(business, now)
    .filter((review) => review.rating >= 4 && review.comment)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 6)
    .map((review) => ({ id: review.id, name: review.displayName.split(" ")[0], rating: review.rating, text: review.comment ?? "", example: true }));
}
