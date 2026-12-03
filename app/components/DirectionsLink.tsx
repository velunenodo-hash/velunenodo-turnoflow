import type { Business } from "../../data/businesses";
import Icon from "./Icon";

// Búsqueda en Google Maps: con la dirección si está cargada; si no, con el nombre y el barrio.
export function directionsUrl({ name, address, zona, city }: Business) {
  const query = `${address || name}, ${zona ?? city}`;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

type DirectionsLinkProps = {
  business: Business;
  className?: string;
  /** Solo el ícono (el nombre accesible no cambia) */
  compact?: boolean;
};

export default function DirectionsLink({ business, className = "", compact = false }: DirectionsLinkProps) {
  return (
    <a
      href={directionsUrl(business)}
      target="_blank"
      rel="noopener noreferrer"
      // Quien usa lector de pantalla sabe de qué negocio es cada botón.
      aria-label={`Cómo llegar a ${business.name}`}
      className={className}
    >
      <Icon name="pin" className="h-4 w-4" />
      <span className={compact ? "sr-only" : undefined}>Cómo llegar</span>
    </a>
  );
}
