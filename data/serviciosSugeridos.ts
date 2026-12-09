// Servicios que el asistente de armado (panel, tarea 271) le sugiere a un negocio nuevo según su rubro.
// Son un punto de partida: el dueño los acepta, cambia el precio o la duración, o los borra.
// Precios orientativos en pesos; duración en minutos.

export type ServicioSugerido = { name: string; duration: number; price: number };

export const RUBROS_DEL_ASISTENTE = [
  "Estética",
  "Manicura y pedicura",
  "Peluquería",
  "Barbería",
  "Masajes",
  "Depilación",
  "Spa",
  "Otro",
] as const;

const SUGERIDOS: Record<string, ServicioSugerido[]> = {
  "Estética": [
    { name: "Limpieza facial", duration: 60, price: 20000 },
    { name: "Perfilado de cejas", duration: 30, price: 8000 },
    { name: "Lifting de pestañas", duration: 60, price: 18000 },
  ],
  "Manicura y pedicura": [
    { name: "Esmaltado semipermanente", duration: 60, price: 13000 },
    { name: "Kapping gel", duration: 90, price: 18000 },
    { name: "Pedicura", duration: 60, price: 15000 },
  ],
  "Peluquería": [
    { name: "Corte", duration: 45, price: 15000 },
    { name: "Color", duration: 120, price: 30000 },
    { name: "Brushing", duration: 40, price: 10000 },
  ],
  "Barbería": [
    { name: "Corte", duration: 40, price: 12000 },
    { name: "Corte y barba", duration: 60, price: 16000 },
    { name: "Perfilado de barba", duration: 20, price: 7000 },
  ],
  "Masajes": [
    { name: "Masaje relajante", duration: 60, price: 24000 },
    { name: "Masaje descontracturante", duration: 60, price: 27000 },
    { name: "Reflexología", duration: 45, price: 20000 },
  ],
  "Depilación": [
    { name: "Depilación con cera: piernas", duration: 45, price: 14000 },
    { name: "Depilación con cera: axilas", duration: 15, price: 6000 },
    { name: "Depilación definitiva: una zona", duration: 30, price: 18000 },
  ],
  "Spa": [
    { name: "Circuito de relax", duration: 90, price: 35000 },
    { name: "Exfoliación corporal", duration: 60, price: 26000 },
    { name: "Facial hidratante", duration: 60, price: 22000 },
  ],
};

// Para un rubro que no está en la lista ("Otro" o uno escrito a mano): una sola línea para completar.
const GENERICO: ServicioSugerido[] = [{ name: "Turno", duration: 60, price: 10000 }];

export function serviciosSugeridos(rubro: string): ServicioSugerido[] {
  return (SUGERIDOS[rubro] ?? GENERICO).map((servicio) => ({ ...servicio }));
}
