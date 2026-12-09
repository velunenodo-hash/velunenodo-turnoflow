// Avance del asistente de armado, guardado en este navegador para poder salir y retomar.
import { readPref, writePref } from "../../../../lib/panelPrefs";
import type { ServicioSugerido } from "../../../../data/serviciosSugeridos";

export type Progreso = {
  /** Paso en el que quedó (1 a 5) */
  paso: number;
  /** Servicios que estaba armando en el paso 2 y todavía no guardó */
  borrador?: ServicioSugerido[];
  /** El rubro para el que se armó el borrador */
  rubroDelBorrador?: string;
  terminado?: boolean;
};

export const progresoKey = (slug: string) => `tf-armado-${slug}`;
// Ya se lo mandó una vez al asistente al entrar al panel: no se lo vuelve a llevar solo.
export const armadoVistoKey = (slug: string) => `tf-armado-visto-${slug}`;

export function leerProgreso(slug: string): Progreso | null {
  try {
    const value = JSON.parse(readPref(progresoKey(slug)) ?? "null");
    return value && typeof value.paso === "number" ? (value as Progreso) : null;
  } catch {
    return null;
  }
}

export function guardarProgreso(slug: string, progreso: Progreso) {
  writePref(progresoKey(slug), JSON.stringify(progreso));
}
