// Negocios de ejemplo (ficticios) para el directorio y los sitios públicos.
// Cada negocio tiene su propia dirección: /site/<slug>
// Glow Esthetic usa fotos (public/demo/*.jpg). Los demás usan ilustraciones de ejemplo
// en public/demo/<slug>/ que se pueden reemplazar por fotos reales con el mismo nombre
// (o cambiando la ruta de acá). Los nombres y datos son inventados.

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
   * Aparece en el carrusel de destacados de la portada. Hoy es un dato fijo; más adelante va a
   * depender del plan de cada negocio.
   */
  featured: boolean;
  /** Rubro corto, sirve para filtrar en el directorio */
  rubro: string;
  city: string;
  /** Barrio o localidad, para filtrar en la portada. Sin dato se usa `city`. */
  zona?: string;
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
  /** Ids de los servicios que se muestran destacados en el inicio */
  featuredServiceIds: number[];
  gallery: GalleryItem[];
  staff: StaffMember[];
  categories: ServiceCategory[];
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

const don_filoCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Cortes",
    services: [
      { id: 101, name: "Corte clásico", price: 12000, duration: "40 min", deposit: 2000, staffIds: [1, 2] },
      { id: 102, name: "Degradé y diseño", price: 15000, duration: "50 min", deposit: 2500, staffIds: [1] },
      { id: 103, name: "Corte infantil", price: 9000, duration: "30 min", deposit: 1500, staffIds: [1, 2] },
    ],
  },
  {
    id: 2,
    name: "Barba",
    services: [
      { id: 201, name: "Perfilado de barba", price: 8000, duration: "30 min", deposit: 1500, staffIds: [2] },
      { id: 202, name: "Afeitado con toalla caliente", price: 11000, duration: "40 min", deposit: 2000, staffIds: [2] },
    ],
  },
];

const salon_rizosCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Color",
    services: [
      { id: 101, name: "Tintura completa", price: 42000, duration: "2 h", deposit: 8000, staffIds: [1] },
      { id: 102, name: "Reflejos", price: 58000, duration: "3 h", deposit: 10000, staffIds: [1] },
      { id: 103, name: "Matiz y brillo", price: 26000, duration: "1 h 15 min", deposit: 5000, staffIds: [1] },
    ],
  },
  {
    id: 2,
    name: "Corte y peinado",
    services: [
      { id: 201, name: "Corte y brushing", price: 22000, duration: "1 h", deposit: 4000, staffIds: [2, 1] },
      { id: 202, name: "Peinado para eventos", price: 30000, duration: "1 h 15 min", deposit: 5000, staffIds: [2] },
    ],
  },
];

const estudio_limaCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Manos",
    services: [
      { id: 101, name: "Semipermanente", price: 15000, duration: "1 h 15 min", deposit: 3000, staffIds: [1, 2] },
      { id: 102, name: "Esculpidas", price: 26000, duration: "2 h", deposit: 5000, staffIds: [1] },
      { id: 103, name: "Nail art simple", price: 9000, duration: "40 min", deposit: 2000, staffIds: [1, 2] },
    ],
  },
  {
    id: 2,
    name: "Pies",
    services: [
      { id: 201, name: "Pedicura clásica", price: 17000, duration: "1 h", deposit: 3000, staffIds: [2] },
      { id: 202, name: "Pedicura con semipermanente", price: 22000, duration: "1 h 15 min", deposit: 4000, staffIds: [2] },
    ],
  },
];

const centro_raizCategories: ServiceCategory[] = [
  {
    id: 1,
    name: "Masajes",
    services: [
      { id: 101, name: "Descontracturante", price: 24000, duration: "1 h", deposit: 4000, staffIds: [1, 2] },
      { id: 102, name: "Piedras calientes", price: 30000, duration: "1 h 15 min", deposit: 5000, staffIds: [2] },
      { id: 103, name: "Masaje en pareja", price: 52000, duration: "1 h", deposit: 9000, staffIds: [1, 2] },
    ],
  },
  {
    id: 2,
    name: "Drenaje",
    services: [
      { id: 201, name: "Drenaje linfático", price: 26000, duration: "1 h", deposit: 4500, staffIds: [2] },
      { id: 202, name: "Pies cansados", price: 14000, duration: "30 min", deposit: 2500, staffIds: [1] },
    ],
  },
];

export const businesses: Business[] = [
  {
    slug: "glowesthetic",
    name: "Glow Esthetic",
    featured: true,
    rubro: "Estética",
    city: "Villa Lugano",
    zona: "Villa Lugano",
    category: "Uñas • Pestañas • Cejas • Facial",
    description:
      "Reservá tratamientos de belleza y bienestar de forma simple, sin esperar respuesta por WhatsApp.",
    whatsapp: "+5491100000001",
    accent: { main: "#9d174d", to: "#7e22ce", soft: "#fce7f3" },
    heroImage: "/demo/hero.jpg",
    badge: { title: "Uñas y estética", text: "Belleza y bienestar en Villa Lugano" },
    featuredServiceIds: [101, 102, 303],
    gallery: [
      { title: "Uñas Soft Gel", image: "/demo/nails1.jpg" },
      { title: "Lifting Pestañas", image: "/demo/lashes1.jpg" },
      { title: "Facial Premium", image: "/demo/facial1.jpg" },
      { title: "Nail Art", image: "/demo/nails1.jpg" },
    ],
    staff: [
      { id: 1, name: "Sofía", role: "Uñas y belleza de pies", image: "/demo/team1.jpg", workingHours: { start: "09:00", end: "18:00" } },
      { id: 2, name: "Camila", role: "Pestañas, cejas y facial", image: "/demo/team2.jpg", workingHours: { start: "10:00", end: "19:00" } },
    ],
    categories: glowCategories,
  },
  {
    slug: "manos-de-seda",
    name: "Manos de Seda",
    featured: true,
    rubro: "Manicura y pedicura",
    city: "Palermo",
    zona: "Palermo",
    category: "Manicura • Pedicura • Spa de manos",
    description:
      "Un lugar tranquilo para cuidar tus manos y tus pies. Elegí tu turno online en un minuto.",
    whatsapp: "+5491100000002",
    accent: { main: "#be123c", to: "#a21caf", soft: "#ffe4e6" },
    heroImage: "/demo/manos-de-seda/hero.svg",
    badge: { title: "Turnos todos los días", text: "Manicura y pedicura en Palermo" },
    featuredServiceIds: [102, 103, 202],
    gallery: [
      { title: "Semipermanente", image: "/demo/manos-de-seda/gallery-1.svg" },
      { title: "Nail art", image: "/demo/manos-de-seda/gallery-2.svg" },
      { title: "Spa de manos", image: "/demo/manos-de-seda/gallery-3.svg" },
      { title: "Pedicura spa", image: "/demo/manos-de-seda/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Lucía", role: "Manicura y nail art", image: "/demo/manos-de-seda/staff-1.svg", workingHours: { start: "09:00", end: "18:00" } },
      { id: 2, name: "Marina", role: "Pedicura y belleza de pies", image: "/demo/manos-de-seda/staff-2.svg", workingHours: { start: "11:00", end: "20:00" } },
    ],
    categories: manosCategories,
  },
  {
    slug: "calma-masajes",
    name: "Calma Masajes",
    featured: true,
    rubro: "Masajes",
    city: "Caballito",
    zona: "Caballito",
    category: "Descontracturantes • Relajantes • Reflexología",
    description:
      "Masajes para soltar la tensión del día. Reservá el horario que mejor te quede.",
    whatsapp: "+5491100000003",
    accent: { main: "#115e59", to: "#0f766e", soft: "#ccfbf1" },
    heroImage: "/demo/calma-masajes/hero.svg",
    badge: { title: "Sala privada", text: "Masajes en Caballito" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Descontracturante", image: "/demo/calma-masajes/gallery-1.svg" },
      { title: "Relajante", image: "/demo/calma-masajes/gallery-2.svg" },
      { title: "Piedras calientes", image: "/demo/calma-masajes/gallery-3.svg" },
      { title: "Reflexología", image: "/demo/calma-masajes/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Diego", role: "Masaje descontracturante", image: "/demo/calma-masajes/staff-1.svg", workingHours: { start: "10:00", end: "19:00" } },
      { id: 2, name: "Ana", role: "Relajantes y reflexología", image: "/demo/calma-masajes/staff-2.svg", workingHours: { start: "12:00", end: "21:00" } },
    ],
    categories: calmaCategories,
  },
  {
    slug: "piel-suave",
    name: "Piel Suave",
    featured: true,
    rubro: "Depilación",
    city: "Belgrano",
    zona: "Belgrano",
    category: "Depilación láser • Cera • Cuidado de la piel",
    description:
      "Depilación y cuidado de la piel con turnos online. Sin esperas ni mensajes de ida y vuelta.",
    whatsapp: "+5491100000004",
    accent: { main: "#9a3412", to: "#b45309", soft: "#ffedd5" },
    heroImage: "/demo/piel-suave/hero.svg",
    badge: { title: "Equipo profesional", text: "Depilación en Belgrano" },
    featuredServiceIds: [101, 103, 201],
    gallery: [
      { title: "Depilación láser", image: "/demo/piel-suave/gallery-1.svg" },
      { title: "Cera", image: "/demo/piel-suave/gallery-2.svg" },
      { title: "Cuidado de la piel", image: "/demo/piel-suave/gallery-3.svg" },
      { title: "Nuestro espacio", image: "/demo/piel-suave/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Julieta", role: "Depilación láser", image: "/demo/piel-suave/staff-1.svg", workingHours: { start: "09:00", end: "17:00" } },
      { id: 2, name: "Romina", role: "Cera y cuidado de la piel", image: "/demo/piel-suave/staff-2.svg", workingHours: { start: "10:00", end: "19:00" } },
    ],
    categories: pielCategories,
  },
  {
    slug: "brisa-spa",
    name: "Brisa Spa",
    featured: true,
    rubro: "Spa",
    city: "Núñez",
    zona: "Núñez",
    category: "Faciales • Rituales de relax • Exfoliación",
    description:
      "Tratamientos faciales y rituales de relax para desconectar. Reservá tu momento online.",
    whatsapp: "+5491100000005",
    accent: { main: "#1d4ed8", to: "#0e7490", soft: "#dbeafe" },
    heroImage: "/demo/brisa-spa/hero.svg",
    badge: { title: "Rituales de relax", text: "Spa en Núñez" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Limpieza facial", image: "/demo/brisa-spa/gallery-1.svg" },
      { title: "Mascarilla", image: "/demo/brisa-spa/gallery-2.svg" },
      { title: "Ritual relax", image: "/demo/brisa-spa/gallery-3.svg" },
      { title: "Exfoliación", image: "/demo/brisa-spa/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Valeria", role: "Faciales", image: "/demo/brisa-spa/staff-1.svg", workingHours: { start: "10:00", end: "19:00" } },
      { id: 2, name: "Paula", role: "Rituales y corporales", image: "/demo/brisa-spa/staff-2.svg", workingHours: { start: "11:00", end: "20:00" } },
    ],
    categories: brisaCategories,
  },
  {
    slug: "don-filo",
    name: "Don Filo Barbería",
    featured: false,
    rubro: "Barbería",
    city: "Palermo",
    zona: "Palermo",
    category: "Cortes • Barba • Afeitado clásico",
    description:
      "Cortes clásicos, barba y afeitado con toalla caliente. Reservá tu silla online.",
    whatsapp: "+5491100000006",
    accent: { main: "#374151", to: "#111827", soft: "#e5e7eb" },
    heroImage: "/demo/don-filo/hero.svg",
    badge: { title: "Corte y barba", text: "Barbería en Palermo" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Degradé", image: "/demo/don-filo/gallery-1.svg" },
      { title: "Barba", image: "/demo/don-filo/gallery-2.svg" },
      { title: "Afeitado", image: "/demo/don-filo/gallery-3.svg" },
      { title: "Corte clásico", image: "/demo/don-filo/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Nicolás", role: "Cortes y degradé", image: "/demo/don-filo/staff-1.svg", workingHours: { start: "10:00", end: "19:00" } },
      { id: 2, name: "Ramiro", role: "Barba y afeitado", image: "/demo/don-filo/staff-2.svg", workingHours: { start: "12:00", end: "21:00" } },
    ],
    categories: don_filoCategories,
  },
  {
    slug: "salon-rizos",
    name: "Salón Rizos",
    featured: false,
    rubro: "Peluquería",
    city: "Caballito",
    zona: "Caballito",
    category: "Color • Corte • Peinados • Tratamientos",
    description:
      "Color, corte y tratamientos para el pelo en un salón cálido. Elegí tu horario online.",
    whatsapp: "+5491100000007",
    accent: { main: "#6d28d9", to: "#4c1d95", soft: "#ede9fe" },
    heroImage: "/demo/salon-rizos/hero.svg",
    badge: { title: "Color y corte", text: "Peluquería en Caballito" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Color", image: "/demo/salon-rizos/gallery-1.svg" },
      { title: "Reflejos", image: "/demo/salon-rizos/gallery-2.svg" },
      { title: "Brushing", image: "/demo/salon-rizos/gallery-3.svg" },
      { title: "Peinado", image: "/demo/salon-rizos/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Julia", role: "Color y reflejos", image: "/demo/salon-rizos/staff-1.svg", workingHours: { start: "09:30", end: "18:30" } },
      { id: 2, name: "Bruno", role: "Corte y peinados", image: "/demo/salon-rizos/staff-2.svg", workingHours: { start: "11:30", end: "20:30" } },
    ],
    categories: salon_rizosCategories,
  },
  {
    slug: "estudio-lima",
    name: "Estudio Lima",
    featured: false,
    rubro: "Manicura y pedicura",
    city: "Flores",
    zona: "Flores",
    category: "Semipermanente • Esculpidas • Pedicura",
    description:
      "Estudio de uñas con semipermanente, esculpidas y diseños a medida. Reservá online.",
    whatsapp: "+5491100000008",
    accent: { main: "#be185d", to: "#86198f", soft: "#fdf2f8" },
    heroImage: "/demo/estudio-lima/hero.svg",
    badge: { title: "Diseños a medida", text: "Uñas en Flores" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Semipermanente", image: "/demo/estudio-lima/gallery-1.svg" },
      { title: "Esculpidas", image: "/demo/estudio-lima/gallery-2.svg" },
      { title: "Nail art", image: "/demo/estudio-lima/gallery-3.svg" },
      { title: "Pedicura", image: "/demo/estudio-lima/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Agustina", role: "Esculpidas y diseño", image: "/demo/estudio-lima/staff-1.svg", workingHours: { start: "10:00", end: "18:00" } },
      { id: 2, name: "Pilar", role: "Semipermanente y pedicura", image: "/demo/estudio-lima/staff-2.svg", workingHours: { start: "13:00", end: "21:00" } },
    ],
    categories: estudio_limaCategories,
  },
  {
    slug: "centro-raiz",
    name: "Centro Raíz",
    featured: false,
    rubro: "Masajes",
    city: "Parque Patricios",
    zona: "Parque Patricios",
    category: "Descontracturante • Piedras calientes • Drenaje",
    description:
      "Masajes descontracturantes, con piedras calientes y drenaje para volver al equilibrio. Reservá tu sesión.",
    whatsapp: "+5491100000009",
    accent: { main: "#854d0e", to: "#713f12", soft: "#fef3c7" },
    heroImage: "/demo/centro-raiz/hero.svg",
    badge: { title: "Masajes", text: "Bienestar en Parque Patricios" },
    featuredServiceIds: [101, 102, 201],
    gallery: [
      { title: "Descontracturante", image: "/demo/centro-raiz/gallery-1.svg" },
      { title: "Piedras", image: "/demo/centro-raiz/gallery-2.svg" },
      { title: "Drenaje", image: "/demo/centro-raiz/gallery-3.svg" },
      { title: "Relax", image: "/demo/centro-raiz/gallery-4.svg" },
    ],
    staff: [
      { id: 1, name: "Marcos", role: "Descontracturante", image: "/demo/centro-raiz/staff-1.svg", workingHours: { start: "09:00", end: "17:00" } },
      { id: 2, name: "Elena", role: "Piedras y drenaje", image: "/demo/centro-raiz/staff-2.svg", workingHours: { start: "14:00", end: "22:00" } },
    ],
    categories: centro_raizCategories,
  },
];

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
export function getFeaturedBusinesses(today: Date = new Date(), list: Business[] = businesses): Business[] {
  const featured = list.filter((business) => business.featured);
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
