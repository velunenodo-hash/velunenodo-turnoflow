// Marcas de "negocio de ejemplo" (ficticio). Se muestran según el campo `example` de cada negocio.
export const EXAMPLE_NO_WHATSAPP = "No disponible en negocios de ejemplo";

/** Etiqueta chica para poner junto al nombre */
export function ExampleTag({ className = "" }: { className?: string }) {
  return (
    <span
      data-testid="example-tag"
      className={`inline-block rounded-full border border-current px-2 py-0.5 text-xs font-semibold ${className}`}
    >
      Ejemplo
    </span>
  );
}
