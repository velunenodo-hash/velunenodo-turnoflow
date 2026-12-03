// Textos y links para compartir un negocio. El link lleva solo el negocio y `?ref=compartido`
// (la página lo ignora; queda para medir de dónde llegan). Nunca datos de la persona ni del turno.
export function businessShareUrl(origin: string, slug: string): string {
  return `${origin}/site/${slug}?ref=compartido`;
}

export function businessShareText(businessName: string): string {
  return `Mirá ${businessName} y reservá tu turno online:`;
}

export function businessWhatsAppShare(businessName: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${businessShareText(businessName)} ${url}`)}`;
}
