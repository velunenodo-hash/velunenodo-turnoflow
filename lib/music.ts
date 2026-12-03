// Temas que un negocio puede elegir para su Explorar (audios propios en public/audio).
export const TRACKS = [
  { id: "lofi-suave", label: "Suave" },
  { id: "bossa-nova", label: "Bossa" },
  { id: "deep-house", label: "Movido" },
  { id: "ambiental", label: "Ambiental" },
  { id: "pop-acustico", label: "Alegre" },
  { id: "funk-suave", label: "Funk" },
] as const;

export const DEFAULT_TRACK = "lofi-suave";

export const isTrack = (value: unknown): value is string => TRACKS.some((track) => track.id === value);
