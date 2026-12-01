// "Cómo llegar": una búsqueda de Google Maps, sin librerías ni claves. Con la dirección cargada se
// busca la dirección; si no, el nombre del negocio y su zona.
// Este archivo no importa nada para que la prueba automática pueda usarlo directamente.
type Place = { name: string; city: string; zona?: string; direccion?: string };

export function buildMapsLink({ name, city, zona, direccion }: Place): string {
  const address = direccion?.trim();
  const area = zona?.trim() || city;
  // La zona acompaña a la dirección para no ir a una calle igual de otro barrio.
  const query = address ? `${address}, ${area}` : `${name}, ${area}`;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
