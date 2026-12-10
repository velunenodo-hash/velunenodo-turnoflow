import type { IconName } from "./Icon";

// Las cinco vistas del panel: las comparten "Hoy..." y las pantallas de configuración (barra de abajo).
export type Tab = "today" | "week" | "services" | "business" | "more";

export const TABS: { value: Tab; label: string; icon: IconName }[] = [
  { value: "today", label: "Hoy", icon: "clock" },
  { value: "week", label: "Turnos", icon: "calendar" },
  { value: "services", label: "Servicios", icon: "scissors" },
  { value: "business", label: "Mi página", icon: "panel" },
  // Lo que se usa menos: clientes, mensajes y recordatorios.
  { value: "more", label: "Más", icon: "grid" },
];

// La pestaña elegida de cada negocio se recuerda mientras la página esté abierta
// (también al ir a "Editar turno" o a Configuración y volver). Solo se escribe en el navegador, al tocarla.
export const rememberedTabs = new Map<string, Tab>();

// Una tarjeta del panel a la que hay que llevar al volver (por ejemplo, desde Configuración → WhatsApp).
// Se usa una sola vez: el panel la busca al cargar, la muestra y la borra.
export const pendingCards = new Map<string, string>();
