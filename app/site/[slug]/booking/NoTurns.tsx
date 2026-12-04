import { buildWhatsAppLink } from "../../../../lib/whatsapp";
import type { Business } from "../../../../data/businesses";

// Sin lugar estos días: una salida para no dejar a la persona trabada.
export default function NoTurns({ business }: { business: Business }) {
  // El número de un negocio de ejemplo es inventado: no se publica.
  const link = business.example ? null : buildWhatsAppLink(business.whatsapp ?? "", `Hola ${business.name}, no encuentro turnos libres en la página.`);

  return (
    <div data-testid="no-turns" className="mt-4 rounded-xl bg-[var(--biz-accent-soft)] p-4 text-center">
      <p className="font-semibold">No hay turnos disponibles estos días{link ? ", escribinos por WhatsApp" : ""}.</p>
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary ui-btn-sm mt-3">
          Escribinos por WhatsApp
        </a>
      ) : (
        <a href={`/site/${business.slug}`} className="ui-btn ui-btn-outline ui-btn-sm mt-3 bg-white">
          Volver al negocio
        </a>
      )}
    </div>
  );
}
