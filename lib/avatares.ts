// Los 12 avatares ilustrados (public/avatares/*.svg): dibujos propios, de ~2-3 KB, sin personas ni marcas reales.
// Rotan para todos, así pesan poco. Se asignan de forma estable según el nombre o el id: la misma persona
// siempre ve el mismo. También quedan listos como opción de "elegir avatar" para las cuentas de clientes.

export type Avatar = { id: string; estilo: string; src: string; alt: string };

const ESTILOS: [string, string][] = [
  ["pop", "pop"],
  ["cumbia", "cumbia"],
  ["urbano", "urbano"],
  ["kpop", "K-pop"],
  ["rock", "rock"],
  ["electronica", "electrónica"],
  ["reggaeton", "reggaetón"],
  ["folklore", "folklore"],
  ["indie", "indie"],
  ["trap", "trap"],
  ["tango", "tango"],
  ["cuarteto", "cuarteto"],
];

export const AVATARES: Avatar[] = ESTILOS.map(([id, estilo]) => ({ id, estilo, src: `/avatares/${id}.svg`, alt: `Avatar estilo ${estilo}` }));

/** Número fijo para un texto (el mismo texto da siempre el mismo número). */
export function huella(clave: string | number): number {
  let hash = 5381;
  for (const letter of String(clave).trim().toLowerCase()) hash = (hash * 33 + letter.charCodeAt(0)) >>> 0;
  return hash;
}

/** El avatar de una persona: estable según su nombre o su id. */
export const avatarPara = (clave: string | number): Avatar => AVATARES[huella(clave) % AVATARES.length];

/**
 * Avatares para una lista de personas, sin repetir mientras haya de sobra (hasta 12). Cada uno parte del
 * que le toca por su nombre y, si ya está usado, sigue al siguiente: el resultado es siempre el mismo.
 */
export function avatarParaCada(claves: (string | number)[]): Avatar[] {
  const usados = new Set<number>();
  return claves.map((clave) => {
    let index = huella(clave) % AVATARES.length;
    if (usados.size < AVATARES.length) {
      while (usados.has(index)) index = (index + 1) % AVATARES.length;
      usados.add(index);
    }
    return AVATARES[index];
  });
}

/** Color de fondo para el círculo con iniciales, según el nombre (oscuro: el texto blanco se lee bien). */
export const colorDeNombre = (nombre: string) => `hsl(${huella(nombre) % 360} 45% 32%)`;
