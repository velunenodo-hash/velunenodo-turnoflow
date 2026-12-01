import type { Business } from "../../data/businesses";
import Icon from "./Icon";
import { buildMapsLink } from "./mapsLink";

type DirectionsLinkProps = {
  business: Business;
  className?: string;
};

export default function DirectionsLink({ business, className = "" }: DirectionsLinkProps) {
  return (
    <a
      href={buildMapsLink(business)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Cómo llegar a ${business.name} (se abre en otra pestaña)`}
      className={className}
    >
      <Icon name="pin" className="h-5 w-5" />
      Cómo llegar
    </a>
  );
}
