// Negocios de ejemplo (ficticios) para el directorio y los sitios públicos.
// Cada negocio tiene su propia dirección: /site/<slug>
// Glow Esthetic usa fotos (public/demo/*.jpg). Los demás usan ilustraciones de ejemplo
// en public/demo/<slug>/ que se pueden reemplazar por fotos reales con el mismo nombre
// (o cambiando la ruta de acá). Los nombres y datos son inventados.

import type { Promo } from "../lib/promo";

export type Service = {
  id: number;
  name: string;
  price: number;
  duration: string;
  deposit: number;
  staffIds: number[];
};

export type ServiceCategory = {
  id: number;
  name: string;
  services: Service[];
};

export type StaffMember = {
  id: number;
  name: string;
  role: string;
  image: string;
  workingHours: { start: string; end: string };
};

export type GalleryItem = {
  title: string;
  image: string;
};

export type Business = {
  slug: string;
  name: string;
  /**
   * Negocio ficticio, de muestra: lo dice en todas las pantallas, no ofrece WhatsApp (el número es
   * inventado y podría ser de otra persona) y no se muestra a Google. En un negocio real: `false`.
   */
  example: boolean;
  /**
   * Aparece en el carrusel de destacados de la portada. Hoy es un dato fijo; más adelante va a
   * depender del plan de cada negocio.
   */
  featured: boolean;
  /** Fecha de alta ("2026-12-01"): da 60 días de gracia para estar entre los destacados sin reseñas. */
  createdAt?: string;
  /** Rubro corto, sirve para filtrar en el directorio */
  rubro: string;
  city: string;
  /** Barrio o localidad, para filtrar en la portada. Sin dato se usa `city`. */
  zona?: string;
  /** Ubicación aproximada, para ordenar por "Cerca tuyo". En los de ejemplo, la de su barrio. */
  location?: { lat: number; lng: number };
  /**
   * Calle y número. Solo la dirección real del negocio: sin dato, el sitio no muestra esa línea ni
   * el botón del mapa (hoy ninguno de ejemplo la tiene).
   */
  address?: string;
  /** Línea corta debajo del nombre */
  category: string;
  description: string;
  /**
   * Número de WhatsApp. Los de acá son DE EJEMPLO (+54 9 11 0000-000X, de relleno): antes de
   * mostrar un sitio a clientes hay que cambiarlos por el número real de cada negocio.
   * Sin número, el sitio no muestra el botón.
   */
  whatsapp?: string;
  /**
   * Usuario de Instagram, sin @. Solo cuentas reales del negocio: un usuario inventado podría ser
   * de otra persona. Sin usuario, el sitio no muestra el botón (hoy ninguno de ejemplo lo tiene).
   */
  instagram?: string;
  /**
   * Color propio del negocio. `main` y `to` forman su gradiente y son oscuros para que el texto
   * blanco encima se lea (contraste 4.5:1 o más). `soft` es un fondo claro para texto oscuro.
   */
  accent: { main: string; to: string; soft: string };
  heroImage: string;
  badge: { title: string; text: string };
  /** Promoción con vencimiento: cinta en la tarjeta y en el sitio hasta el último día (lib/promo.ts) */
  promo?: Promo;
  /** Ids de los servicios que se muestran destacados en el inicio */
  featuredServiceIds: number[];
  gallery: GalleryItem[];
  /** Tema de public/audio (sin ".mp3") que suena en Explorar. Sin dato: "lofi-suave". */
  music?: string;
  staff: StaffMember[];
  categories: ServiceCategory[];
  /** Preguntas frecuentes propias del negocio (3 a 5). Sin ninguna, el sitio no muestra la sección. */
  faqs?: { question: string; answer: string }[];
};

const glowCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Uñas",
    services: [
      {
        id: 101,
        name: "Semipermanente",
        price: 14000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 102,
        name: "Kapping de uñas",
        price: 21000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [1, 2],
      },
      {
        id: 103,
        name: "Esculpidas N° 1",
        price: 24000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 104,
        name: "Esculpidas N° 2",
        price: 23000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 105,
        name: "Esculpidas N° 3",
        price: 26000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [1],
      },
    ],
  },
  {
    id: 2,
    name: "Pestañas",
    services: [
      {
        id: 201,
        name: "Tecnológica 6D",
        price: 27000,
        duration: "1 h 30 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 202,
        name: "Pestañas FOXY",
        price: 28000,
        duration: "1 h 30 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 203,
        name: "Tecnológica 4D",
        price: 25000,
        duration: "1 h 30 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 204,
        name: "Pestañas clásicas",
        price: 22000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 205,
        name: "Pestañas híbridas",
        price: 23000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [2],
      },
    ],
  },
  {
    id: 3,
    name: "Cejas y lifting de pestañas",
    services: [
      {
        id: 301,
        name: "Lifting de pestañas + perfilado + laminado",
        price: 33000,
        duration: "1 h 50 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 302,
        name: "Perfilado + laminado + henna",
        price: 22000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 303,
        name: "Lifting de pestañas",
        price: 20000,
        duration: "1 h 5 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 304,
        name: "Perfilado + henna",
        price: 14000,
        duration: "50 min",
        deposit: 3000,
        staffIds: [2],
      },
    ],
  },
  {
    id: 4,
    name: "Cosmetología",
    services: [
      {
        id: 401,
        name: "Limpieza profunda con dermaplaning",
        price: 25000,
        duration: "50 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 402,
        name: "Limpieza facial premium",
        price: 28000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 403,
        name: "Hidratación facial",
        price: 22000,
        duration: "45 min",
        deposit: 3000,
        staffIds: [2],
      },
    ],
  },
  {
    id: 5,
    name: "Belleza de pies",
    services: [
      {
        id: 501,
        name: "Belleza de pies completa",
        price: 18000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 502,
        name: "Pedicuría + esmaltado",
        price: 21000,
        duration: "1 h 15 min",
        deposit: 3000,
        staffIds: [1],
      },
    ],
  },
];

const manosCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Manos",
    services: [
      { id: 101, name: "Manicura clásica", price: 12000, duration: "45 min", deposit: 2000, staffIds: [1] },
      { id: 102, name: "Esmaltado semipermanente", price: 15000, duration: "1 h", deposit: 2000, staffIds: [1] },
      { id: 103, name: "Nail art simple", price: 17000, duration: "1 h 15 min", deposit: 2000, staffIds: [1] },
      { id: 104, name: "Spa de manos", price: 14000, duration: "50 min", deposit: 2000, staffIds: [1] },
    ],
  },
  {
    id: 2,
    name: "Pies",
    services: [
      { id: 201, name: "Pedicura clásica", price: 16000, duration: "1 h", deposit: 2000, staffIds: [2] },
      { id: 202, name: "Pedicura spa", price: 19000, duration: "1 h 15 min", deposit: 2000, staffIds: [2] },
    ],
  },
];

const calmaCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Masajes corporales",
    services: [
      { id: 101, name: "Masaje descontracturante", price: 21000, duration: "50 min", deposit: 4000, staffIds: [1] },
      { id: 102, name: "Masaje relajante con aceites", price: 23000, duration: "1 h", deposit: 4000, staffIds: [1, 2] },
      { id: 103, name: "Piedras calientes", price: 27000, duration: "1 h 15 min", deposit: 4000, staffIds: [2] },
    ],
  },
  {
    id: 2,
    name: "Pies y cabeza",
    services: [
      { id: 201, name: "Reflexología de pies", price: 15000, duration: "40 min", deposit: 3000, staffIds: [2] },
      { id: 202, name: "Masaje craneofacial", price: 12000, duration: "30 min", deposit: 3000, staffIds: [1] },
    ],
  },
];

const pielCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Depilación láser",
    services: [
      { id: 101, name: "Piernas completas", price: 28000, duration: "50 min", deposit: 5000, staffIds: [1] },
      { id: 102, name: "Axilas", price: 9000, duration: "20 min", deposit: 2000, staffIds: [1] },
      { id: 103, name: "Bikini", price: 14000, duration: "30 min", deposit: 3000, staffIds: [1] },
    ],
  },
  {
    id: 2,
    name: "Cera",
    services: [
      { id: 201, name: "Cera en piernas", price: 12000, duration: "40 min", deposit: 2000, staffIds: [2] },
      { id: 202, name: "Cera facial", price: 6000, duration: "20 min", deposit: 1000, staffIds: [2] },
    ],
  },
];

const brisaCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Faciales",
    services: [
      { id: 101, name: "Limpieza facial profunda", price: 26000, duration: "1 h", deposit: 4000, staffIds: [1] },
      { id: 102, name: "Hidratación con mascarilla", price: 22000, duration: "45 min", deposit: 4000, staffIds: [1] },
      { id: 103, name: "Peeling suave", price: 24000, duration: "50 min", deposit: 4000, staffIds: [1] },
    ],
  },
  {
    id: 2,
    name: "Rituales de relax",
    services: [
      { id: 201, name: "Ritual relax", price: 38000, duration: "1 h 30 min", deposit: 6000, staffIds: [2] },
      { id: 202, name: "Exfoliación corporal", price: 24000, duration: "50 min", deposit: 4000, staffIds: [2] },
    ],
  },
];

const barberiaCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Cortes",
    services: [
      { id: 101, name: "Corte clásico", price: 9000, duration: "40 min", deposit: 2000, staffIds: [1, 2] },
      { id: 102, name: "Corte y degradé", price: 11000, duration: "50 min", deposit: 2000, staffIds: [1] },
      { id: 103, name: "Corte infantil", price: 7500, duration: "30 min", deposit: 1500, staffIds: [2] },
    ],
  },
  {
    id: 2,
    name: "Barba",
    services: [
      { id: 201, name: "Perfilado de barba", price: 6000, duration: "30 min", deposit: 1500, staffIds: [1, 2] },
      { id: 202, name: "Corte + barba", price: 14000, duration: "1 h 10 min", deposit: 2500, staffIds: [1] },
    ],
  },
];

const peluqueriaCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Corte y peinado",
    services: [
      { id: 101, name: "Corte de pelo", price: 12000, duration: "45 min", deposit: 2500, staffIds: [1, 2] },
      { id: 102, name: "Brushing", price: 9000, duration: "40 min", deposit: 2000, staffIds: [2] },
      { id: 103, name: "Peinado de fiesta", price: 18000, duration: "1 h 15 min", deposit: 3500, staffIds: [2] },
    ],
  },
  {
    id: 2,
    name: "Color y tratamientos",
    services: [
      { id: 201, name: "Color completo", price: 32000, duration: "2 h 30 min", deposit: 6000, staffIds: [1] },
      { id: 202, name: "Mechas", price: 45000, duration: "3 h", deposit: 8000, staffIds: [1] },
      { id: 203, name: "Tratamiento de keratina", price: 38000, duration: "2 h", deposit: 7000, staffIds: [1, 2] },
    ],
  },
];

const limaCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Manos",
    services: [
      { id: 101, name: "Esmaltado semipermanente", price: 13000, duration: "1 h", deposit: 3000, staffIds: [1, 2] },
      { id: 102, name: "Uñas esculpidas", price: 22000, duration: "2 h", deposit: 4000, staffIds: [1] },
      { id: 103, name: "Retiro y cuidado", price: 8000, duration: "40 min", deposit: 2000, staffIds: [2] },
    ],
  },
  {
    id: 2,
    name: "Diseños y pies",
    services: [
      { id: 201, name: "Nail art por uña", price: 1500, duration: "10 min", deposit: 1500, staffIds: [1] },
      { id: 202, name: "Pedicura con esmaltado", price: 16000, duration: "1 h", deposit: 3000, staffIds: [2] },
    ],
  },
];

const raizCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Masajes",
    services: [
      { id: 101, name: "Masaje relajante", price: 24000, duration: "1 h", deposit: 4000, staffIds: [1, 2] },
      { id: 102, name: "Masaje descontracturante", price: 27000, duration: "1 h", deposit: 4500, staffIds: [1] },
      { id: 103, name: "Masaje con piedras calientes", price: 32000, duration: "1 h 15 min", deposit: 5000, staffIds: [2] },
    ],
  },
  {
    id: 2,
    name: "Para mejorar la postura",
    services: [
      { id: 201, name: "Espalda y cuello", price: 18000, duration: "40 min", deposit: 3000, staffIds: [1] },
      { id: 202, name: "Piernas cansadas", price: 18000, duration: "40 min", deposit: 3000, staffIds: [2] },
    ],
  },
];

export const businesses: Business[] = [
  {
    slug: "glowesthetic",
    music: "pop-acustico",
    name: "Glow Esthetic",
    example: true,
    featured: true,
    rubro: "Estética",
    city: "Villa Lugano",
    zona: "Villa Lugano",
    category: "Uñas • Pestañas • Cejas • Facial",
    description:
      "Reservá tratamientos de belleza y bienestar de forma simple, sin esperar respuesta por WhatsApp.",
    whatsapp: "+5491100000001",
    location: { lat: -34.677, lng: -58.472 },
    promo: { text: "20% en tu primera visita", until: "2027-12-31" },
    accent: { main: "#9d174d", to: "#7e22ce", soft: "#fce7f3" },
    heroImage: "/demo/hero.jpg",
    badge: { title: "Uñas y estética", text: "Belleza y bienestar en Villa Lugano" },
    featuredServiceIds: [101, 102, 303],
    gallery: [
      { title: "Uñas Soft Gel", image: "/demo/nails1.jpg" },
      { title: "Lifting Pestañas", image: "/demo/lashes1.jpg" },
      { title: "Facial Premium", image: "/demo/facial1.jpg" },
      { title: "Rincón de manicura", image: "/demo/glowesthetic/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/glowesthetic/gallery-6.svg" },
      { title: "Herramientas de trabajo", image: "/demo/glowesthetic/gallery-7.svg" },
    ],
    staff: [
      { id: 1, name: "Sofía", role: "Uñas y belleza de pies", image: "/demo/team1.jpg", workingHours: { start: "09:00", end: "18:00" } },
      { id: 2, name: "Camila", role: "Pestañas, cejas y facial", image: "/demo/team2.jpg", workingHours: { start: "10:00", end: "19:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Glow Esthetic?", answer: "Elegís el servicio, la profesional, el día y el horario, y dejás tu nombre y tu teléfono. No hace falta crear una cuenta: el turno queda pendiente hasta que el salón lo confirme." },
      { question: "¿Puedo combinar uñas y pestañas el mismo día?", answer: "Se puede, pero cada servicio se reserva por separado. Si querés los dos seguidos, elegí horarios consecutivos o escribinos por WhatsApp y lo coordinamos." },
      { question: "¿Qué pasa si llego tarde?", answer: "Avisanos por WhatsApp apenas lo sepas. Según la agenda del día vemos si se puede atender con menos tiempo o conviene mover el turno." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el salón por WhatsApp. Desde esta página no se cancela ni se cambia. Las condiciones, como la seña, las pone el negocio." },
    ],
    categories: glowCategories,
  },
  {
    slug: "manos-de-seda",
    music: "ambiental",
    name: "Manos de Seda",
    example: true,
    featured: true,
    rubro: "Manicura y pedicura",
    city: "Palermo",
    zona: "Palermo",
    category: "Manicura • Pedicura • Spa de manos",
    description:
      "Un lugar tranquilo para cuidar tus manos y tus pies. Elegí tu turno online en un minuto.",
    whatsapp: "+5491100000002",
    location: { lat: -34.588, lng: -58.424 },
    promo: { text: "2x1 en esmaltado de invierno", until: "2026-08-31" },
    accent: { main: "#be123c", to: "#a21caf", soft: "#ffe4e6" },
    heroImage: "/demo/manos-de-seda/hero.svg",
    badge: { title: "Turnos todos los días", text: "Manicura y pedicura en Palermo" },
    featuredServiceIds: [102, 103, 202],
    gallery: [
      { title: "Semipermanente", image: "/demo/manos-de-seda/gallery-1.svg" },
      { title: "Nail art", image: "/demo/manos-de-seda/gallery-2.svg" },
      { title: "Spa de manos", image: "/demo/manos-de-seda/gallery-3.svg" },
      { title: "Pedicura spa", image: "/demo/manos-de-seda/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/manos-de-seda/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/manos-de-seda/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Lucía", role: "Manicura y nail art", image: "/demo/manos-de-seda/staff-1.svg", workingHours: { start: "09:00", end: "18:00" } },
      { id: 2, name: "Marina", role: "Pedicura y belleza de pies", image: "/demo/manos-de-seda/staff-2.svg", workingHours: { start: "11:00", end: "20:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Manos de Seda?", answer: "Elegís servicio, profesional, día y horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que el estudio lo confirme." },
      { question: "¿Tengo que ir con las uñas sin esmalte?", answer: "Para manicura y pedicura conviene llegar sin esmalte si es posible. Si traés uno puesto, lo sacamos en el turno; consultá antes si eso cambia el tiempo reservado." },
      { question: "¿Puedo ir con una persona acompañante?", answer: "Consultalo antes por WhatsApp: depende del lugar disponible el día de tu turno." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el estudio por WhatsApp. Desde esta página no se cancela ni se cambia." },
    ],
    categories: manosCategories,
  },
  {
    slug: "calma-masajes",
    music: "deep-house",
    name: "Calma Masajes",
    example: true,
    featured: true,
    rubro: "Masajes",
    city: "Caballito",
    zona: "Caballito",
    category: "Descontracturantes • Relajantes • Reflexología",
    description:
      "Masajes para soltar la tensión del día. Reservá el horario que mejor te quede.",
    whatsapp: "+5491100000003",
    location: { lat: -34.619, lng: -58.440 },
    accent: { main: "#115e59", to: "#0f766e", soft: "#ccfbf1" },
    heroImage: "/demo/calma-masajes/hero.svg",
    badge: { title: "Sala privada", text: "Masajes en Caballito" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Descontracturante", image: "/demo/calma-masajes/gallery-1.svg" },
      { title: "Relajante", image: "/demo/calma-masajes/gallery-2.svg" },
      { title: "Piedras calientes", image: "/demo/calma-masajes/gallery-3.svg" },
      { title: "Reflexología", image: "/demo/calma-masajes/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/calma-masajes/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/calma-masajes/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Diego", role: "Masaje descontracturante", image: "/demo/calma-masajes/staff-1.svg", workingHours: { start: "10:00", end: "19:00" } },
      { id: 2, name: "Ana", role: "Relajantes y reflexología", image: "/demo/calma-masajes/staff-2.svg", workingHours: { start: "12:00", end: "21:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Calma Masajes?", answer: "Elegís el masaje, la profesional, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que el centro lo confirme." },
      { question: "¿Qué masaje me conviene si es mi primera vez?", answer: "Si buscás relajarte, un masaje relajante suele ser el más suave. Si tenés contracturas, el descontracturante trabaja más profundo. Ante la duda, escribinos y te orientamos." },
      { question: "¿Qué tengo que llevar?", answer: "Con ropa cómoda alcanza. Si tenés una lesión, una molestia puntual o alguna condición de salud, contáselo al profesional antes de empezar." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el centro por WhatsApp. Desde esta página no se cancela ni se cambia. Las condiciones las pone el negocio." },
    ],
    categories: calmaCategories,
  },
  {
    slug: "piel-suave",
    music: "funk-suave",
    name: "Piel Suave",
    example: true,
    featured: true,
    rubro: "Depilación",
    city: "Belgrano",
    zona: "Belgrano",
    category: "Depilación láser • Cera • Cuidado de la piel",
    description:
      "Depilación y cuidado de la piel con turnos online. Sin esperas ni mensajes de ida y vuelta.",
    whatsapp: "+5491100000004",
    location: { lat: -34.562, lng: -58.458 },
    accent: { main: "#9a3412", to: "#b45309", soft: "#ffedd5" },
    heroImage: "/demo/piel-suave/hero.svg",
    badge: { title: "Equipo profesional", text: "Depilación en Belgrano" },
    featuredServiceIds: [101, 103, 201],
    gallery: [
      { title: "Depilación láser", image: "/demo/piel-suave/gallery-1.svg" },
      { title: "Cera", image: "/demo/piel-suave/gallery-2.svg" },
      { title: "Cuidado de la piel", image: "/demo/piel-suave/gallery-3.svg" },
      { title: "Nuestro espacio", image: "/demo/piel-suave/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/piel-suave/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/piel-suave/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Julieta", role: "Depilación láser", image: "/demo/piel-suave/staff-1.svg", workingHours: { start: "09:00", end: "17:00" } },
      { id: 2, name: "Romina", role: "Cera y cuidado de la piel", image: "/demo/piel-suave/staff-2.svg", workingHours: { start: "10:00", end: "19:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Piel Suave?", answer: "Elegís la zona o tratamiento, la profesional, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que el centro lo confirme." },
      { question: "¿Cómo me preparo para la depilación?", answer: "Cada técnica tiene sus indicaciones, por ejemplo el largo del vello o evitar el sol antes. Consultá por WhatsApp qué corresponde para tu tratamiento." },
      { question: "¿Cuántas sesiones necesito?", answer: "Depende de la técnica y de cada persona. En tu primera visita la profesional te dice cuántas sesiones conviene y cada cuánto." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el centro por WhatsApp. Desde esta página no se cancela ni se cambia." },
    ],
    categories: pielCategories,
  },
  {
    slug: "brisa-spa",
    music: "bossa-nova",
    name: "Brisa Spa",
    example: true,
    featured: true,
    rubro: "Spa",
    city: "Núñez",
    zona: "Núñez",
    category: "Faciales • Rituales de relax • Exfoliación",
    description:
      "Tratamientos faciales y rituales de relax para desconectar. Reservá tu momento online.",
    whatsapp: "+5491100000005",
    location: { lat: -34.544, lng: -58.463 },
    accent: { main: "#1d4ed8", to: "#0e7490", soft: "#dbeafe" },
    heroImage: "/demo/brisa-spa/hero.svg",
    badge: { title: "Rituales de relax", text: "Spa en Núñez" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Limpieza facial", image: "/demo/brisa-spa/gallery-1.svg" },
      { title: "Mascarilla", image: "/demo/brisa-spa/gallery-2.svg" },
      { title: "Ritual relax", image: "/demo/brisa-spa/gallery-3.svg" },
      { title: "Exfoliación", image: "/demo/brisa-spa/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/brisa-spa/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/brisa-spa/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Valeria", role: "Faciales", image: "/demo/brisa-spa/staff-1.svg", workingHours: { start: "10:00", end: "19:00" } },
      { id: 2, name: "Paula", role: "Rituales y corporales", image: "/demo/brisa-spa/staff-2.svg", workingHours: { start: "11:00", end: "20:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Brisa Spa?", answer: "Elegís el ritual o tratamiento, la profesional, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que el spa lo confirme." },
      { question: "¿Conviene llegar con anticipación?", answer: "Sí, llegar unos minutos antes te permite relajarte y empezar a tu hora. Si vas a llegar tarde, avisanos por WhatsApp." },
      { question: "¿Puedo regalar un turno?", answer: "Consultanos por WhatsApp y vemos cómo hacerlo para la persona que quieras sorprender." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el spa por WhatsApp. Desde esta página no se cancela ni se cambia. Las condiciones las pone el negocio." },
    ],
    categories: brisaCategories,
  },
  {
    slug: "barberia-don-ciro",
    music: "bossa-nova",
    name: "Barbería Don Ciro",
    example: true,
    featured: false,
    rubro: "Barbería",
    city: "Palermo",
    zona: "Palermo",
    category: "Cortes • Barba • Perfilado",
    description:
      "Cortes clásicos y de moda, barba perfilada y buena charla. Reservá tu silla online.",
    whatsapp: "+5491100000006",
    location: { lat: -34.580, lng: -58.430 },
    accent: { main: "#1e293b", to: "#334155", soft: "#e2e8f0" },
    heroImage: "/demo/barberia-don-ciro/hero.svg",
    badge: { title: "Corte con turno", text: "Barbería en Palermo" },
    featuredServiceIds: [101, 102, 202],
    gallery: [
      { title: "Corte clásico", image: "/demo/barberia-don-ciro/gallery-1.svg" },
      { title: "Degradé", image: "/demo/barberia-don-ciro/gallery-2.svg" },
      { title: "Perfilado de barba", image: "/demo/barberia-don-ciro/gallery-3.svg" },
      { title: "Corte infantil", image: "/demo/barberia-don-ciro/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/barberia-don-ciro/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/barberia-don-ciro/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Mateo", role: "Cortes y degradé", image: "/demo/barberia-don-ciro/staff-1.svg", workingHours: { start: "10:00", end: "19:00" } },
      { id: 2, name: "Tomás", role: "Barba y corte clásico", image: "/demo/barberia-don-ciro/staff-2.svg", workingHours: { start: "12:00", end: "21:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en la barbería?", answer: "Elegís el corte o servicio, el barbero, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que la barbería lo confirme." },
      { question: "¿Puedo pedir corte y barba juntos?", answer: "Sí. Reservá los dos servicios en horarios seguidos o escribinos por WhatsApp para dejarlo armado." },
      { question: "¿Atienden sin turno?", answer: "La agenda online es la forma más segura de tener lugar. Si pasás sin turno, depende de los huecos que haya ese día." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con la barbería por WhatsApp. Desde esta página no se cancela ni se cambia." },
    ],
    categories: barberiaCategories,
  },
  {
    slug: "tijera-viva",
    music: "pop-acustico",
    name: "Peluquería Tijera Viva",
    example: true,
    featured: false,
    rubro: "Peluquería",
    city: "Caballito",
    zona: "Caballito",
    category: "Corte • Color • Peinados",
    description:
      "Corte, color y peinados para todos los días y para las ocasiones especiales. Pedí tu turno online.",
    whatsapp: "+5491100000007",
    location: { lat: -34.614, lng: -58.446 },
    accent: { main: "#5b21b6", to: "#4338ca", soft: "#ede9fe" },
    heroImage: "/demo/tijera-viva/hero.svg",
    badge: { title: "Color y corte", text: "Peluquería en Caballito" },
    featuredServiceIds: [101, 201, 203],
    gallery: [
      { title: "Corte de pelo", image: "/demo/tijera-viva/gallery-1.svg" },
      { title: "Color", image: "/demo/tijera-viva/gallery-2.svg" },
      { title: "Brushing", image: "/demo/tijera-viva/gallery-3.svg" },
      { title: "Peinado de fiesta", image: "/demo/tijera-viva/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/tijera-viva/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/tijera-viva/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Julieta", role: "Colorista y cortes", image: "/demo/tijera-viva/staff-1.svg", workingHours: { start: "09:30", end: "18:30" } },
      { id: 2, name: "Romina", role: "Peinados y brushing", image: "/demo/tijera-viva/staff-2.svg", workingHours: { start: "11:00", end: "20:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en la peluquería?", answer: "Elegís el servicio, el profesional, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que la peluquería lo confirme." },
      { question: "¿Puedo cambiarme el color en una sola visita?", answer: "Depende de tu cabello y del color que busques. Escribinos por WhatsApp con una foto y te decimos cuánto tiempo reservar." },
      { question: "¿Tengo que lavarme el pelo antes de ir?", answer: "Para un corte, mejor llegar con el pelo limpio. Para color, consultá antes qué conviene en tu caso." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con la peluquería por WhatsApp. Desde esta página no se cancela ni se cambia." },
    ],
    categories: peluqueriaCategories,
  },
  {
    slug: "estudio-lima",
    music: "deep-house",
    name: "Estudio Lima Uñas",
    example: true,
    featured: false,
    rubro: "Manicura y pedicura",
    city: "Flores",
    zona: "Flores",
    category: "Semipermanente • Esculpidas • Nail art",
    description:
      "Estudio de uñas con diseños a medida, esmaltado duradero y pedicura. Reservá tu turno online.",
    whatsapp: "+5491100000008",
    location: { lat: -34.628, lng: -58.464 },
    accent: { main: "#15803d", to: "#4d7c0f", soft: "#dcfce7" },
    heroImage: "/demo/estudio-lima/hero.svg",
    badge: { title: "Diseños a medida", text: "Uñas en Flores" },
    featuredServiceIds: [101, 102, 202],
    gallery: [
      { title: "Semipermanente", image: "/demo/estudio-lima/gallery-1.svg" },
      { title: "Esculpidas", image: "/demo/estudio-lima/gallery-2.svg" },
      { title: "Nail art", image: "/demo/estudio-lima/gallery-3.svg" },
      { title: "Pedicura", image: "/demo/estudio-lima/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/estudio-lima/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/estudio-lima/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Lara", role: "Esculpidas y nail art", image: "/demo/estudio-lima/staff-1.svg", workingHours: { start: "10:00", end: "18:00" } },
      { id: 2, name: "Agustina", role: "Semipermanente y pedicura", image: "/demo/estudio-lima/staff-2.svg", workingHours: { start: "13:00", end: "21:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Estudio Lima?", answer: "Elegís el servicio, la profesional, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que el estudio lo confirme." },
      { question: "¿Puedo llevar una idea de diseño?", answer: "Sí, podés mostrar una foto de referencia en el turno. Si es un diseño elaborado, avisanos antes por WhatsApp para reservar el tiempo justo." },
      { question: "¿Cada cuánto conviene renovar el semipermanente?", answer: "Suele depender de cómo crecen tus uñas. En el turno la profesional te dice cuándo volver." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el estudio por WhatsApp. Desde esta página no se cancela ni se cambia." },
    ],
    categories: limaCategories,
  },
  {
    slug: "centro-raiz",
    music: "lofi-suave",
    name: "Centro de masajes Raíz",
    example: true,
    featured: false,
    rubro: "Masajes",
    city: "Parque Patricios",
    zona: "Parque Patricios",
    category: "Relajantes • Descontracturantes • Piedras calientes",
    description:
      "Masajes para soltar tensiones y aliviar la espalda, en un ambiente tranquilo. Reservá online.",
    whatsapp: "+5491100000009",
    location: { lat: -34.637, lng: -58.401 },
    accent: { main: "#854d0e", to: "#a16207", soft: "#fef3c7" },
    heroImage: "/demo/centro-raiz/hero.svg",
    badge: { title: "Masajes a medida", text: "Centro en Parque Patricios" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Masaje relajante", image: "/demo/centro-raiz/gallery-1.svg" },
      { title: "Descontracturante", image: "/demo/centro-raiz/gallery-2.svg" },
      { title: "Piedras calientes", image: "/demo/centro-raiz/gallery-3.svg" },
      { title: "Espalda y cuello", image: "/demo/centro-raiz/gallery-4.svg" },
      { title: "Sala de atención", image: "/demo/centro-raiz/gallery-5.svg" },
      { title: "Nuestra entrada", image: "/demo/centro-raiz/gallery-6.svg" },
    ],
    staff: [
      { id: 1, name: "Natalia", role: "Masajes descontracturantes", image: "/demo/centro-raiz/staff-1.svg", workingHours: { start: "08:30", end: "17:30" } },
      { id: 2, name: "Emilio", role: "Relajantes y piedras", image: "/demo/centro-raiz/staff-2.svg", workingHours: { start: "12:00", end: "21:00" } },
    ],
    faqs: [
      { question: "¿Cómo reservo un turno en Centro Raíz?", answer: "Elegís el masaje, el profesional, el día y el horario, y dejás tu nombre y tu teléfono. El turno queda pendiente hasta que el centro lo confirme." },
      { question: "¿Qué son las piedras calientes?", answer: "Es un masaje que combina el trabajo manual con piedras tibias para aflojar la tensión. Si tenés dudas sobre si te conviene, consultanos." },
      { question: "¿Hay algo que tenga que avisar antes?", answer: "Sí: si tenés una lesión, embarazo o alguna condición de salud, contáselo al profesional antes de empezar para que adapte el masaje." },
      { question: "¿Puedo cancelar o cambiar mi turno?", answer: "Sí, hablando con el centro por WhatsApp. Desde esta página no se cancela ni se cambia." },
    ],
    categories: raizCategories,
  },
];

// Solo para la prueba automática: ver cómo queda un negocio real ("all" o una lista de slugs).
// En la página publicada la variable no existe y todos siguen siendo de ejemplo.
const qaReal = process.env.NEXT_PUBLIC_QA_REAL_BUSINESSES;
if (qaReal) {
  for (const business of businesses) {
    if (qaReal === "all" || qaReal.split(",").includes(business.slug)) business.example = false;
  }
}

const MAX_FEATURED = 6;

// Día del año (0 = 1 de enero) con la fecha local de Argentina. El servidor puede estar en hora
// universal, por eso no alcanza con su fecha.
function dayOfYear(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);

  return (Date.UTC(part("year"), part("month") - 1, part("day")) - Date.UTC(part("year"), 0, 1)) / 86_400_000;
}

/**
 * Hasta 6 negocios destacados. El orden rota cada día para que ninguno quede siempre primero
 * (y, si hubiera más de 6, para que todos tengan sus días en el carrusel).
 */
export const FEATURED_MIN_AVERAGE = 4;
export const FEATURED_MIN_REVIEWS = 5;
export const FEATURED_GRACE_DAYS = 60;

type RatingByBusiness = Record<string, { average: number; total: number } | undefined>;

/**
 * Calidad mínima para estar entre los destacados (docs/resenas.md, sección 9). Si todavía nadie tiene
 * calificación no se filtra nada. Sin fecha de alta ni datos del negocio, tampoco se lo saca.
 */
export function meetsFeaturedBar(business: Business, ratings: RatingByBusiness, today: Date): boolean {
  if (Object.keys(ratings).length === 0) return true;
  const rating = ratings[business.slug];
  if (rating && rating.total >= FEATURED_MIN_REVIEWS && rating.average >= FEATURED_MIN_AVERAGE) return true;
  if (!business.createdAt) return !rating || rating.total < FEATURED_MIN_REVIEWS;
  return today.getTime() - new Date(`${business.createdAt}T00:00:00`).getTime() <= FEATURED_GRACE_DAYS * 86_400_000;
}

export function getFeaturedBusinesses(
  today: Date = new Date(),
  list: Business[] = businesses,
  ratings: RatingByBusiness = {},
): Business[] {
  const featured = list.filter((business) => business.featured && meetsFeaturedBar(business, ratings, today));
  if (featured.length === 0) return [];

  const start = dayOfYear(today) % featured.length;

  return [...featured.slice(start), ...featured.slice(0, start)].slice(0, MAX_FEATURED);
}

export function getBusinessBySlug(slug: string): Business | undefined {
  return businesses.find((business) => business.slug === slug);
}

export function getAllServices(business: Business): Service[] {
  return business.categories.flatMap((category) => category.services);
}
